import type { ReactNode } from 'react';
import { useState } from 'react';
import { useLocation } from 'react-router';
import type { InfiniteList } from '#source/client/design-system/infinite-list';
import type { CheckChoice } from '#source/client/design-system/stretched-checkbox';
import type { LotAction } from '#source/client/features/lots/lot-actions';
import type { GroupLotsView } from '#source/contract/api';
import type { ListFilter, ListedLot } from '#source/contract/shared';
import { loadGroupLots } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { useInfiniteList } from '#source/client/design-system/infinite-list';
import { useLatestCallback } from '#source/client/design-system/latest-callback';
import { Space, Stack } from '#source/client/design-system/layout';
import { SearchBox } from '#source/client/design-system/search-box';
import { ListView } from '#source/client/design-system/view-preference';
import { pageSearch } from '#source/client/dialog-routing';
import { useLotActions } from '#source/client/features/lots/lot-actions';
import { FilterBar } from '#source/client/features/lots/lot-filters';
import { LotResults } from '#source/client/features/lots/lot-results';
import { SelectionActions } from '#source/client/features/lots/lot-selection';
import { PauseStrip } from '#source/client/features/lots/pause-strip';
import { TodaySummary } from '#source/client/features/lots/today-summary';
import { useNavigate } from '#source/client/navigate';
import { groupLotsPath } from '#source/client/paths';
import { screenCopy } from '#source/client/texts/screen-copy';
import { listFilterFrom, listQuery, withActiveDefault } from '#source/contract/list-query';
import { textLimits, TextKind } from '#source/domain/field-limits';

export function LotsBoard(props: LotsBoardProps): ReactNode {
  const { groupId, shownView, view } = props;
  const { filter, page } = view.list;
  const { changeSelecting, chosenIds, clearChoice, isSelecting, setChosenIds } = useLotChoice();
  const list = useLotPages(groupId, view);
  const actions = useLotActions(groupId, pageSearch(useLocation().search));
  const startOnLot = useLatestCallback((action: LotAction, item: ListedLot): void => {
    actions.start({ action, items: [item], onDone: props.onRefresh });
  });
  const chosenItems = list.items.filter((item) => chosenIds.has(item.opportunity.id));
  const shownChoice: ReadonlySet<string> = new Set(chosenItems.map((item) => item.opportunity.id));
  const finish = (): void => {
    changeSelecting(false);
    props.onRefresh();
  };
  return (
    <>
      <LotsFilterBar
        groupId={groupId}
        isSelecting={isSelecting}
        onSelectingChange={changeSelecting}
        view={view}
      />
      <Stack gap={Space.NONE}>
        <SelectionActions
          allChoice={allChoiceFor(shownView, list.items, chosenItems, setChosenIds)}
          chosenItems={chosenItems}
          isRestoring={actions.isRestoring}
          isShown={isSelecting}
          onAction={(action) => {
            actions.start({ action, items: chosenItems, onDone: finish });
          }}
          onClear={clearChoice}
          statuses={filter.statuses}
        />
        <Stack gap={Space.XLARGE}>
          {actions.feedback}
          <LotResults
            filter={filter}
            hasItems={page.items.length > 0}
            isRefreshing={props.isRefreshing}
            isSelecting={isSelecting}
            list={list}
            listPath={(query) => groupLotsPath(groupId, query)}
            onAction={startOnLot}
            selection={{ chosenIds: shownChoice, onChange: setChosenIds }}
            view={shownView}
          />
        </Stack>
      </Stack>
    </>
  );
}

function LotsFilterBar(props: LotsFilterBarProps): ReactNode {
  const { groupId, isSelecting, view } = props;
  const { digest, group, list } = view;
  const location = useLocation();
  const shownParameters = new URLSearchParams(pageSearch(location.search));
  const listPath = (query: URLSearchParams): string => groupLotsPath(groupId, query);
  return (
    <>
      <TodaySummary digest={digest} />
      {group.assumptions.targetReturnInBasisPoints == null ? <PauseStrip /> : null}
      <FilterBar
        filter={listFilterFrom(withActiveDefault(shownParameters))}
        groupId={groupId}
        listPath={listPath}
        places={list.places}
        ranges={list.ranges}
        search={
          <SearchField filter={list.filter} key={list.filter.searchText} listPath={listPath} />
        }
        selectToggle={
          <Button
            look={ButtonLook.SECONDARY}
            onClick={() => {
              props.onSelectingChange(!isSelecting);
            }}
            size={ButtonSize.SMALL}
          >
            {isSelecting ? copy.action.cancel : copy.action.select}
          </Button>
        }
      />
    </>
  );
}

function useLotChoice(): LotChoice {
  const [chosenIds, setChosenIds] = useState<ReadonlySet<string>>(new Set());
  const [isSelecting, setIsSelecting] = useState(false);
  const clearChoice = (): void => {
    setChosenIds(new Set());
  };
  const changeSelecting = (isNowSelecting: boolean): void => {
    setIsSelecting(isNowSelecting);
    clearChoice();
  };
  return { changeSelecting, chosenIds, clearChoice, isSelecting, setChosenIds };
}

function useLotPages(groupId: string, view: GroupLotsView): InfiniteList<ListedLot> {
  const { filter, page } = view.list;
  return useInfiniteList({
    firstItems: page.items,
    firstPageNumber: page.pageNumber,
    load: async (pageNumber) => {
      const next = await loadGroupLots(groupId, listQuery(filter, pageNumber));
      return next.list.page.items;
    },
    pageCount: page.pageCount,
  });
}

function allChoiceFor(
  view: ListView,
  items: ReadonlyArray<ListedLot>,
  chosenItems: ReadonlyArray<ListedLot>,
  choose: (opportunityIds: ReadonlySet<string>) => void,
): CheckChoice | null {
  switch (view) {
    case ListView.CARDS:
      return {
        isChecked: items.length > 0 && chosenItems.length === items.length,
        label: copy.lot.selectShown,
        onChange: (isChecked): void => {
          choose(new Set(isChecked ? items.map((item) => item.opportunity.id) : []));
        },
      };
    case ListView.TABLE:
      return null;
  }
}

function SearchField(props: SearchFieldProps): ReactNode {
  const navigate = useNavigate();
  return (
    <SearchBox
      clearLabel={screenCopy.filter.clearSearch}
      defaultValue={props.filter.searchText}
      label={screenCopy.filter.search}
      maximumLength={textLimits[TextKind.LINE].maximumLength}
      name="search"
      onSearch={(searchText) => {
        navigate(props.listPath(listQuery({ ...props.filter, searchText })));
      }}
      submitLabel={screenCopy.filter.submit}
    />
  );
}

type LotChoice = {
  changeSelecting: (isSelecting: boolean) => void;
  chosenIds: ReadonlySet<string>;
  clearChoice: () => void;
  isSelecting: boolean;
  setChosenIds: (chosenIds: ReadonlySet<string>) => void;
};

type LotsBoardProps = {
  groupId: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  shownView: ListView;
  view: GroupLotsView;
};

type LotsFilterBarProps = {
  groupId: string;
  isSelecting: boolean;
  onSelectingChange: (isSelecting: boolean) => void;
  view: GroupLotsView;
};

type SearchFieldProps = { filter: ListFilter; listPath: (query: URLSearchParams) => string };
