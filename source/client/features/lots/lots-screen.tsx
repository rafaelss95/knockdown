import type { ReactNode } from 'react';
import { useDeferredValue, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { InfiniteList } from '#source/client/design-system/infinite-list';
import type { LotAction, LotActionHandler } from '#source/client/features/lots/lot-actions';
import type { LotSelection } from '#source/client/features/lots/lot-list';
import type { GroupLotsView } from '#source/contract/api';
import type { ListFilter, ListedLot } from '#source/contract/shared';
import { loadGroupLots } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { Button, ButtonLink, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { EmptyState } from '#source/client/design-system/empty-state';
import { FileUpIcon, PenIcon, SearchIcon } from '#source/client/design-system/icon';
import { useInfiniteList } from '#source/client/design-system/infinite-list';
import { useLatestCallback } from '#source/client/design-system/latest-callback';
import { ListSentinel } from '#source/client/design-system/list-sentinel';
import { PageHeader } from '#source/client/design-system/page-header';
import { SearchBox } from '#source/client/design-system/search-box';
import {
  ListView,
  saveListView,
  storedListView,
  useSmallScreen,
} from '#source/client/design-system/view-preference';
import { ViewToggle } from '#source/client/design-system/view-toggle';
import { openDialogRoutes, pageSearch, useAcceptedParameters } from '#source/client/dialog-routing';
import { ListScreen } from '#source/client/features/common/list-screen';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { NewLotForm } from '#source/client/features/common/new-lot-form';
import { RouteListSkeleton } from '#source/client/features/common/route-skeleton';
import { useShapeRecording } from '#source/client/features/common/shape-recording';
import { TargetForm } from '#source/client/features/common/target-form';
import { useLotActions } from '#source/client/features/lots/lot-actions';
import { FilterBar } from '#source/client/features/lots/lot-filters';
import { LotCards, LotTable } from '#source/client/features/lots/lot-list';
import { SelectionActions } from '#source/client/features/lots/lot-selection';
import { PauseStrip } from '#source/client/features/lots/pause-strip';
import { TodaySummary } from '#source/client/features/lots/today-summary';
import { formatPercent } from '#source/client/format';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { groupLotsPath, importPath } from '#source/client/paths';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  emptySearchTitle,
  groupTargetChipText,
  lotsSummaryText,
} from '#source/client/texts/sentences';
import { DIALOG_PARAMETER } from '#source/contract/app-addresses';
import {
  ListQueryName,
  listFilterFrom,
  listQuery,
  withActiveDefault,
} from '#source/contract/list-query';
import { textLimits, TextKind } from '#source/domain/field-limits';

const listQueryNames = Object.values(ListQueryName);
const FIRST_PAGE_NUMBER = 1;
const FIRST_SHOWN_COUNT = 12;

export function GroupLotsScreen(): ReactNode {
  const params = useParams();
  const location = useLocation();
  const groupId = params.groupId ?? '';
  const loaded = useLoadedView(
    async () => loadGroupLots(groupId, new URLSearchParams(pageSearch(location.search))),
    `${groupId}${pageSearch(location.search)}`,
  );
  const handleChanged = loaded.reload;
  const handleRefresh = loaded.refresh;
  const navigate = useNavigate();
  usePageTitle(copy.lot.title);
  useAcceptedParameters(listQueryNames);
  const canonicalView = loaded.view;
  useEffect(() => {
    if (canonicalView == null) {
      return;
    }
    const canonical = listQuery(canonicalView.list.filter, canonicalView.list.page.pageNumber);
    if (isSameQuery(canonical, new URLSearchParams(pageSearch(location.search)))) {
      return;
    }
    for (const route of openDialogRoutes(location.search)) {
      canonical.append(DIALOG_PARAMETER, route);
    }
    const search = canonical.toString();
    void navigate(
      { pathname: location.pathname, search: search.length === 0 ? '' : `?${search}` },
      { replace: true },
    );
  }, [canonicalView, location.pathname, location.search, navigate]);
  const stale = loaded.lastView?.group.id === groupId ? loaded.lastView : null;
  const shown = loaded.view ?? stale;
  useShapeRecording(loaded.error == null ? shown : null);
  if (shown != null && loaded.error == null) {
    return (
      <LotsContent
        groupId={groupId}
        isRefreshing={loaded.view == null || loaded.isRefreshing}
        onChanged={handleChanged}
        onRefresh={handleRefresh}
        view={shown}
      />
    );
  }
  return <LoadedScreen loaded={loaded}>{() => null}</LoadedScreen>;
}

function allChoiceFor(
  view: ListView,
  items: readonly ListedLot[],
  chosenItems: readonly ListedLot[],
  choose: (opportunityIds: ReadonlySet<string>) => void,
): AllChoice | null {
  switch (view) {
    case ListView.CARDS:
      return {
        isChecked: items.length > 0 && chosenItems.length === items.length,
        label: copy.lot.selectShown,
        onChange: (isChecked) => {
          choose(new Set(isChecked ? items.map((item) => item.opportunity.id) : []));
        },
      };
    case ListView.TABLE:
      return null;
  }
}

function isSameQuery(one: URLSearchParams, other: URLSearchParams): boolean {
  const sorted = (query: URLSearchParams): string =>
    [...query.entries()]
      .map(([name, value]) => `${name}=${value}`)
      .toSorted()
      .join('&');
  return sorted(one) === sorted(other);
}

function LotResults(props: LotResultsProps): ReactNode {
  if (props.isRefreshing) {
    return <RouteListSkeleton view={props.view} />;
  }
  if (!props.hasItems) {
    const empty = emptyResults(props.filter, props.listPath);
    return (
      <EmptyState icon={SearchIcon} text={empty.text} title={empty.title}>
        <ButtonLink href={empty.clearPath} look={ButtonLook.SECONDARY}>
          {empty.clearLabel}
        </ButtonLink>
      </EmptyState>
    );
  }
  return (
    <LoadedLots
      isSelecting={props.isSelecting}
      list={props.list}
      onAction={props.onAction}
      selection={props.selection}
      view={props.view}
    />
  );
}

function LoadedLots(props: LoadedLotsProps): ReactNode {
  const { list } = props;
  const shownItems = useDeferredValue(list.items, firstShown(list.items));
  const isChoiceShown = useDeferredValue(props.isSelecting);
  return (
    <>
      <LotList
        items={shownItems}
        onAction={props.onAction}
        selection={isChoiceShown ? props.selection : null}
        view={props.view}
      />
      {list.hasMore && shownItems === list.items ? (
        <ListSentinel
          isLoading={list.isLoading}
          isWatching={list.isWatching}
          loadingText={copy.lot.loadingMore}
          onReached={list.handleReached}
        />
      ) : null}
    </>
  );
}

function firstShown(items: readonly ListedLot[]): readonly ListedLot[] {
  return items.length > FIRST_SHOWN_COUNT ? items.slice(0, FIRST_SHOWN_COUNT) : items;
}

function LotList(props: LotListProps): ReactNode {
  switch (props.view) {
    case ListView.CARDS:
      return <LotCards items={props.items} onAction={props.onAction} selection={props.selection} />;
    case ListView.TABLE:
      return <LotTable items={props.items} onAction={props.onAction} selection={props.selection} />;
  }
}

function LotsContent(props: LotsContentProps): ReactNode {
  const [listView, setListView] = useState(storedListView(ListScreen.LOTS));
  const chooseView = (chosen: ListView): void => {
    setListView(chosen);
    saveListView(ListScreen.LOTS, chosen);
  };
  const listPath = (query: URLSearchParams): string => groupLotsPath(props.groupId, query);
  const location = useLocation();
  const addressFilter = listFilterFrom(
    withActiveDefault(new URLSearchParams(pageSearch(location.search))),
  );
  const [chosenIds, setChosenIds] = useState<ReadonlySet<string>>(new Set());
  const [isSelecting, setIsSelecting] = useState(false);
  const changeSelecting = (isNowSelecting: boolean): void => {
    setIsSelecting(isNowSelecting);
    setChosenIds(new Set());
  };
  const isPaused: boolean = props.view.group.assumptions.targetReturnInBasisPoints == null;
  const isSmallScreen = useSmallScreen();
  const shownView: ListView = isSmallScreen ? ListView.CARDS : listView;
  const list = useInfiniteList({
    firstItems: props.view.list.page.items,
    firstPageNumber: props.view.list.page.pageNumber,
    load: async (pageNumber) => {
      const next = await loadGroupLots(
        props.groupId,
        listQuery(props.view.list.filter, pageNumber),
      );
      return next.list.page.items;
    },
    pageCount: props.view.list.page.pageCount,
  });
  const actions = useLotActions(props.groupId, pageSearch(location.search));
  const startOnLot = useLatestCallback((action: LotAction, item: ListedLot): void => {
    actions.start({ action, items: [item], onDone: props.onRefresh });
  });
  const chosenItems = list.items.filter((item) => chosenIds.has(item.opportunity.id));
  const shownChoice: ReadonlySet<string> = new Set(chosenItems.map((item) => item.opportunity.id));
  const hasLots = props.view.list.totalCount > 0 || props.view.archivedCount > 0;
  return (
    <>
      <PageHeader
        actions={
          <>
            {isSmallScreen ? null : <ViewToggle onChoose={chooseView} view={listView} />}
            {props.view.list.totalCount === 0 ? null : (
              <NewLotForm
                groupId={props.groupId}
                triggerLook={ButtonLook.SECONDARY}
                triggerSize={ButtonSize.SMALL}
              />
            )}
            {props.view.isAdmin ? (
              <TargetForm
                assumptions={props.view.group.assumptions}
                groupId={props.groupId}
                onView={() => {
                  props.onChanged();
                }}
                triggerIcon={isPaused ? undefined : PenIcon}
                triggerLabel={
                  isPaused
                    ? undefined
                    : groupTargetChipText(
                        formatPercent(props.view.group.assumptions.targetReturnInBasisPoints),
                      )
                }
                triggerLook={isPaused ? undefined : ButtonLook.SECONDARY}
              />
            ) : null}
          </>
        }
        subtitle={lotsSummaryText(
          props.view.list.totalCount,
          props.view.digest.worthwhileCount,
          props.view.digest.belowTargetCount,
          props.view.digest.auctions.length,
        )}
        title={copy.lot.title}
      />
      {hasLots ? (
        <>
          <TodaySummary digest={props.view.digest} />
          {isPaused ? <PauseStrip /> : null}
          <FilterBar
            filter={addressFilter}
            groupId={props.groupId}
            listPath={listPath}
            places={props.view.list.places}
            ranges={props.view.list.ranges}
            search={
              <SearchField
                filter={props.view.list.filter}
                key={props.view.list.filter.searchText}
                listPath={listPath}
              />
            }
            selectToggle={
              <Button
                look={ButtonLook.SECONDARY}
                onClick={() => {
                  changeSelecting(!isSelecting);
                }}
                size={ButtonSize.SMALL}
              >
                {isSelecting ? copy.action.cancel : copy.action.select}
              </Button>
            }
          />
          <SelectionActions
            allChoice={allChoiceFor(shownView, list.items, chosenItems, setChosenIds)}
            chosenItems={chosenItems}
            isRestoring={actions.isRestoring}
            isShown={isSelecting}
            onAction={(action) => {
              actions.start({
                action,
                items: chosenItems,
                onDone: () => {
                  changeSelecting(false);
                  props.onRefresh();
                },
              });
            }}
            onClear={() => {
              setChosenIds(new Set());
            }}
            statuses={props.view.list.filter.statuses}
          />
          {actions.feedback}
          <LotResults
            filter={props.view.list.filter}
            hasItems={props.view.list.page.items.length > 0}
            isRefreshing={props.isRefreshing}
            isSelecting={isSelecting}
            list={list}
            listPath={listPath}
            onAction={startOnLot}
            selection={{ chosenIds: shownChoice, onChange: setChosenIds }}
            view={shownView}
          />
        </>
      ) : (
        <EmptyState icon={FileUpIcon} text={copy.lot.empty} title={props.view.group.name}>
          <ButtonLink href={importPath(props.groupId)}>{copy.import.title}</ButtonLink>
          <NewLotForm groupId={props.groupId} triggerLook={ButtonLook.SECONDARY} />
        </EmptyState>
      )}
    </>
  );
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
        void navigate(
          props.listPath(listQuery({ ...props.filter, searchText }, FIRST_PAGE_NUMBER)),
        );
      }}
      submitLabel={screenCopy.filter.submit}
    />
  );
}

function emptyResults(
  filter: ListFilter,
  listPath: (query: URLSearchParams) => string,
): EmptyResults {
  if (filter.searchText.length === 0) {
    return {
      clearLabel: copy.action.clearAll,
      clearPath: listPath(new URLSearchParams()),
      text: screenCopy.filter.empty,
      title: copy.lot.title,
    };
  }
  return {
    clearLabel: screenCopy.filter.clearSearch,
    clearPath: listPath(listQuery({ ...filter, searchText: '' }, FIRST_PAGE_NUMBER)),
    text: screenCopy.filter.emptySearchHelp,
    title: emptySearchTitle(filter.searchText),
  };
}

type AllChoice = { isChecked: boolean; label: string; onChange: (isChecked: boolean) => void };
type EmptyResults = { clearLabel: string; clearPath: string; text: string; title: string };

type LoadedLotsProps = {
  isSelecting: boolean;
  list: InfiniteList<ListedLot>;
  onAction: LotActionHandler;
  selection: LotSelection;
  view: ListView;
};

type LotResultsProps = {
  filter: ListFilter;
  hasItems: boolean;
  isRefreshing: boolean;
  isSelecting: boolean;
  list: InfiniteList<ListedLot>;
  listPath: (query: URLSearchParams) => string;
  onAction: LotActionHandler;
  selection: LotSelection;
  view: ListView;
};

type LotsContentProps = {
  groupId: string;
  isRefreshing: boolean;
  onChanged: () => void;
  onRefresh: () => void;
  view: GroupLotsView;
};

type SearchFieldProps = { filter: ListFilter; listPath: (query: URLSearchParams) => string };

type LotListProps = {
  items: GroupLotsView['list']['page']['items'];
  onAction: LotActionHandler;
  selection: LotSelection | null;
  view: ListView;
};
