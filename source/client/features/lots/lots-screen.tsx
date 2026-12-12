import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { InfiniteList } from '#source/client/design-system/infinite-list';
import type { LotSelection } from '#source/client/features/lots/lot-list';
import type { GroupLotsView } from '#source/contract/api';
import type { ListFilter, OpportunityListItem } from '#source/contract/shared';
import { loadGroupLots } from '#source/client/api/groups';
import { copy, emptySearchTitle, groupTargetChipText, lotsSummaryText } from '#source/client/copy';
import { Button, ButtonLink, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state';
import { FileUpIcon, PenIcon, SearchIcon } from '#source/client/design-system/icon';
import { useInfiniteList } from '#source/client/design-system/infinite-list';
import { ListSentinel } from '#source/client/design-system/list-sentinel';
import { PageHeader } from '#source/client/design-system/page-header';
import { SearchBox } from '#source/client/design-system/search-box';
import {
  ListSkeleton,
  ScreenSkeleton,
  SkeletonSection,
  SkeletonVariant,
} from '#source/client/design-system/skeleton';
import {
  ListView,
  saveListView,
  storedListView,
  useSmallScreen,
} from '#source/client/design-system/view-preference';
import { ViewToggle } from '#source/client/design-system/view-toggle';
import { openDialogRoutes, pageSearch, useAcceptedParameters } from '#source/client/dialog-routing';
import { Loaded } from '#source/client/features/common/loaded';
import { NewLotForm } from '#source/client/features/common/new-lot-form';
import { TargetForm } from '#source/client/features/common/target-form';
import { FilterBar } from '#source/client/features/lots/lot-filters';
import { LotCards, LotTable } from '#source/client/features/lots/lot-list';
import { SelectionActions } from '#source/client/features/lots/lot-selection';
import { PauseStrip } from '#source/client/features/lots/pause-strip';
import { TodaySummary } from '#source/client/features/lots/today-summary';
import { formatPercent } from '#source/client/format';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { groupLotsPath, importPath } from '#source/client/paths';
import { DIALOG_PARAMETER } from '#source/contract/app-addresses';
import { ListQueryName, listQuery } from '#source/contract/list-query';

const LOTS_SCREEN = 'lots';
const listQueryNames = Object.values(ListQueryName);
const FIRST_PAGE_NUMBER = 1;
const SKELETON_ROW_COUNT = 6;
const lotsSkeletonSections = [SkeletonSection.PANEL, SkeletonSection.TOOLBAR] as const;
const SKELETON_COLUMN_COUNT = 5;

export function GroupLotsScreen(): ReactNode {
  const params = useParams();
  const location = useLocation();
  const groupId = params.groupId ?? '';
  const loaded = useLoadedView(
    async () => loadGroupLots(groupId, new URLSearchParams(pageSearch(location.search))),
    `${groupId}${pageSearch(location.search)}`,
  );
  const handleChanged = loaded.reload;
  const navigate = useNavigate();
  usePageTitle(copy.lots);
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
  if (shown != null && loaded.error == null) {
    return (
      <LotsContent
        groupId={groupId}
        isRefreshing={loaded.view == null}
        onChanged={handleChanged}
        view={shown}
      />
    );
  }
  return (
    <Loaded
      fallback={
        <ScreenSkeleton
          columnCount={SKELETON_COLUMN_COUNT}
          rowCount={SKELETON_ROW_COUNT}
          sections={lotsSkeletonSections}
          variant={skeletonVariantOf(storedListView(LOTS_SCREEN))}
        />
      }
      loaded={loaded}
    >
      {() => null}
    </Loaded>
  );
}

function allChoiceFor(
  view: ListView,
  items: readonly OpportunityListItem[],
  chosenItems: readonly OpportunityListItem[],
  choose: (opportunityIds: ReadonlySet<string>) => void,
): AllChoice | null {
  switch (view) {
    case ListView.CARDS:
      return {
        isChecked: items.length > 0 && chosenItems.length === items.length,
        label: copy.selectShownLots,
        onChange: (isChecked) =>
          choose(new Set(isChecked ? items.map((item) => item.opportunity.id) : [])),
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
  const { list } = props;
  if (props.isRefreshing) {
    return (
      <ListSkeleton
        columnCount={SKELETON_COLUMN_COUNT}
        rowCount={SKELETON_ROW_COUNT}
        variant={skeletonVariantOf(props.view)}
      />
    );
  }
  if (!props.hasItems) {
    const empty = emptyResults(props.filter, props.listPath);
    return (
      <EmptyState icon={SearchIcon} text={empty.text} title={empty.title} tone={EmptyTone.QUIET}>
        <ButtonLink href={empty.clearPath} tone={ButtonTone.SECONDARY}>
          {empty.clearLabel}
        </ButtonLink>
      </EmptyState>
    );
  }
  return (
    <>
      <LotList
        items={list.items}
        onChanged={props.onChanged}
        selection={props.selection}
        view={props.view}
      />
      {list.hasMore ? (
        <ListSentinel
          failedText={copy.loadingMoreLotsFailed}
          hasFailed={list.hasFailed}
          isLoading={list.isLoading}
          loadingText={copy.loadingMoreLots}
          onRetry={() => list.retry()}
          sentinel={list.sentinel}
        />
      ) : null}
    </>
  );
}

function LotList(props: LotListProps): ReactNode {
  switch (props.view) {
    case ListView.CARDS:
      return (
        <LotCards items={props.items} onChanged={props.onChanged} selection={props.selection} />
      );
    case ListView.TABLE:
      return (
        <LotTable items={props.items} onChanged={props.onChanged} selection={props.selection} />
      );
  }
}

function skeletonVariantOf(view: ListView): SkeletonVariant {
  switch (view) {
    case ListView.CARDS:
      return SkeletonVariant.CARDS;
    case ListView.TABLE:
      return SkeletonVariant.TABLE;
  }
}

function LotsContent(props: LotsContentProps): ReactNode {
  const [listView, setListView] = useState(storedListView(LOTS_SCREEN));
  const chooseView = (chosen: ListView): void => {
    setListView(chosen);
    saveListView(LOTS_SCREEN, chosen);
  };
  const listPath = (query: URLSearchParams): string => groupLotsPath(props.groupId, query);
  const [chosenIds, setChosenIds] = useState<ReadonlySet<string>>(new Set());
  const [isSelecting, setIsSelecting] = useState(false);
  const stopSelecting = (): void => {
    setIsSelecting(false);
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
                triggerSize={ButtonSize.SMALL}
                triggerTone={ButtonTone.SECONDARY}
              />
            )}
            {props.view.isAdmin ? (
              <TargetForm
                assumptions={props.view.group.assumptions}
                groupId={props.groupId}
                onView={() => props.onChanged()}
                triggerIcon={isPaused ? undefined : PenIcon}
                triggerLabel={
                  isPaused
                    ? undefined
                    : groupTargetChipText(
                        formatPercent(props.view.group.assumptions.targetReturnInBasisPoints),
                      )
                }
                triggerTone={isPaused ? undefined : ButtonTone.SECONDARY}
              />
            ) : null}
          </>
        }
        subtitle={lotsSummaryText(
          props.view.list.totalCount,
          props.view.digest.worthwhile.length,
          props.view.digest.belowTargetCount,
          props.view.digest.auctions.length,
        )}
        title={copy.lots}
      />
      {hasLots ? (
        <>
          <TodaySummary digest={props.view.digest} />
          {isPaused ? <PauseStrip /> : null}
          <FilterBar
            filter={props.view.list.filter}
            groupId={props.groupId}
            listPath={listPath}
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
                isPressed={isSelecting}
                onClick={() => (isSelecting ? stopSelecting() : setIsSelecting(true))}
                size={ButtonSize.SMALL}
                tone={ButtonTone.SECONDARY}
              >
                {isSelecting ? copy.cancel : copy.select}
              </Button>
            }
          />
          <SelectionActions
            allChoice={allChoiceFor(shownView, list.items, chosenItems, setChosenIds)}
            chosenItems={chosenItems}
            groupId={props.groupId}
            isShown={isSelecting}
            onClear={() => setChosenIds(new Set())}
            onDone={() => {
              stopSelecting();
              props.onChanged();
            }}
          />
          <LotResults
            filter={props.view.list.filter}
            hasItems={props.view.list.page.items.length > 0}
            isRefreshing={props.isRefreshing}
            list={list}
            listPath={listPath}
            onChanged={props.onChanged}
            selection={isSelecting ? { chosenIds: shownChoice, onChange: setChosenIds } : null}
            view={shownView}
          />
        </>
      ) : (
        <EmptyState
          icon={FileUpIcon}
          text={copy.emptyOpportunities}
          title={props.view.group.name}
          tone={EmptyTone.QUIET}
        >
          <ButtonLink href={importPath(props.groupId)}>{copy.imports}</ButtonLink>
          <NewLotForm groupId={props.groupId} triggerTone={ButtonTone.SECONDARY} />
        </EmptyState>
      )}
    </>
  );
}

function SearchField(props: SearchFieldProps): ReactNode {
  const navigate = useNavigate();
  return (
    <SearchBox
      clearLabel={copy.clearSearch}
      defaultValue={props.filter.searchText}
      label={copy.searchLots}
      name="search"
      onSearch={(searchText) => {
        void navigate(
          props.listPath(listQuery({ ...props.filter, searchText }, FIRST_PAGE_NUMBER)),
        );
      }}
      submitLabel={copy.searchSubmit}
    />
  );
}

function emptyResults(
  filter: ListFilter,
  listPath: (query: URLSearchParams) => string,
): EmptyResults {
  if (filter.searchText.length === 0) {
    return {
      clearLabel: copy.clearAll,
      clearPath: listPath(new URLSearchParams()),
      text: copy.emptyFilteredLots,
      title: copy.lots,
    };
  }
  return {
    clearLabel: copy.clearSearch,
    clearPath: listPath(listQuery({ ...filter, searchText: '' }, FIRST_PAGE_NUMBER)),
    text: copy.emptySearchHelp,
    title: emptySearchTitle(filter.searchText),
  };
}

type AllChoice = {
  isChecked: boolean;
  label: string;
  onChange: (isChecked: boolean) => void;
};
type EmptyResults = {
  clearLabel: string;
  clearPath: string;
  text: string;
  title: string;
};

type LotResultsProps = {
  filter: ListFilter;
  hasItems: boolean;
  isRefreshing: boolean;
  list: InfiniteList<OpportunityListItem>;
  listPath: (query: URLSearchParams) => string;
  onChanged: () => void;
  selection: LotSelection | null;
  view: ListView;
};

type LotsContentProps = {
  groupId: string;
  isRefreshing: boolean;
  onChanged: () => void;
  view: GroupLotsView;
};

type SearchFieldProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
};

type LotListProps = {
  items: GroupLotsView['list']['page']['items'];
  onChanged: () => void;
  selection: LotSelection | null;
  view: ListView;
};
