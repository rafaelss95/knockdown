import type { ReactNode } from 'react';
import { Fragment, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { InfiniteList } from '#source/client/parts/infinite-list.ts';
import type { GroupLotsView } from '#source/contract/api.ts';
import type { FeedEntry, ListFilter, OpportunityListItem } from '#source/contract/shared.ts';
import { activityDetail } from '#source/client/activity.ts';
import { loadGroupLots } from '#source/client/api/groups.ts';
import {
  changesAlertText,
  copy,
  groupTargetChipText,
  importedAtText,
  lotsSummaryText,
  todayWorthwhileText,
} from '#source/client/copy.ts';
import { formatPercent, formatShortDate, formatShortMoment } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ActivityFeed } from '#source/client/parts/activity-feed.tsx';
import { Button, ButtonLink, ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { Sheet } from '#source/client/parts/dialog.tsx';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { useInfiniteList } from '#source/client/parts/infinite-list.ts';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { FilterBar } from '#source/client/parts/lot-filters.tsx';
import { LotCards, LotTable } from '#source/client/parts/lot-list.tsx';
import { NewLotDialog } from '#source/client/parts/new-lot-dialog.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { Panel, PanelStyle } from '#source/client/parts/panel.tsx';
import { ListSkeleton, ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { TargetDialog } from '#source/client/parts/target-dialog.tsx';
import { Tooltip } from '#source/client/parts/tooltip.tsx';
import { ViewToggle } from '#source/client/parts/view-toggle.tsx';
import { groupLotsPath, importPath, lotPath } from '#source/client/paths.ts';
import {
  ListView,
  saveListView,
  storedListView,
  usePhoneScreen,
} from '#source/client/view-preference.ts';
import { listQuery } from '#source/contract/list-query.ts';
import { ActivityKind } from '#source/contract/shared.ts';

const LOTS_SCREEN = 'lots';
const FIRST_PAGE_NUMBER = 1;
const SKELETON_ROW_COUNT = 6;
const SKELETON_COLUMN_COUNT = 5;

export function GroupLotsScreen(): ReactNode {
  const params = useParams();
  const location = useLocation();
  const groupId = params['groupId'] ?? '';
  const loaded = useLoadedView(
    async () => loadGroupLots(groupId, new URLSearchParams(location.search)),
    `${groupId}${location.search}`,
  );
  const handleChanged = loaded.reload;
  usePageTitle(copy.lots);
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
          variant={SkeletonVariant.TABLE}
        />
      }
      loaded={loaded}
    >
      {() => null}
    </Loaded>
  );
}

function LotResults(props: LotResultsProps): ReactNode {
  const { list } = props;
  if (props.isRefreshing) {
    return (
      <ListSkeleton
        columnCount={SKELETON_COLUMN_COUNT}
        rowCount={SKELETON_ROW_COUNT}
        variant={props.view === ListView.TABLE ? SkeletonVariant.TABLE : SkeletonVariant.FORM}
      />
    );
  }
  if (!props.hasItems) {
    return (
      <EmptyState
        icon={IconKind.SEARCH}
        text={copy.emptyFilteredLots}
        title={copy.lots}
        tone={EmptyTone.QUIET}
      >
        <ButtonLink href={props.listPath(new URLSearchParams())} tone={ButtonTone.SECONDARY}>
          {copy.clearAll}
        </ButtonLink>
      </EmptyState>
    );
  }
  return (
    <>
      <LotList items={list.items} onChanged={props.onChanged} view={props.view} />
      {list.hasMore ? (
        <div aria-busy={list.isLoading} className="list-sentinel" ref={list.sentinel}>
          {list.hasFailed ? (
            <>
              <output>{copy.loadingMoreLotsFailed}</output>
              <Button
                onClick={() => list.retry()}
                size={ButtonSize.SMALL}
                tone={ButtonTone.SECONDARY}
              >
                {copy.tryAgain}
              </Button>
            </>
          ) : (
            <>
              <span className="list-spinner" />
              <output>{copy.loadingMoreLots}</output>
            </>
          )}
        </div>
      ) : null}
    </>
  );
}

function LotList(props: LotListProps): ReactNode {
  if (props.view === ListView.TABLE) {
    return <LotTable items={props.items} onChanged={props.onChanged} />;
  }
  return <LotCards items={props.items} onChanged={props.onChanged} />;
}

function LotsContent(props: LotsContentProps): ReactNode {
  const [listView, setListView] = useState(storedListView(LOTS_SCREEN));
  const chooseView = (chosen: ListView): void => {
    setListView(chosen);
    saveListView(LOTS_SCREEN, chosen);
  };
  const listPath = (query: URLSearchParams): string => groupLotsPath(props.groupId, query);
  const isPaused: boolean = props.view.group.assumptions.targetReturnInBasisPoints == null;
  const isPhone = usePhoneScreen();
  const shownView: ListView = isPhone ? ListView.CARDS : listView;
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
  return (
    <>
      <PageHeader
        actions={
          <>
            {isPhone ? null : <ViewToggle onChoose={chooseView} view={listView} />}
            {props.view.list.totalCount === 0 ? null : (
              <NewLotDialog
                groupId={props.groupId}
                triggerSize={ButtonSize.SMALL}
                triggerTone={ButtonTone.SECONDARY}
              />
            )}
            {isPaused ? (
              <TargetDialog
                assumptions={props.view.group.assumptions}
                groupId={props.groupId}
                onView={() => props.onChanged()}
              />
            ) : (
              <TargetDialog
                assumptions={props.view.group.assumptions}
                groupId={props.groupId}
                onView={() => props.onChanged()}
                triggerIcon={IconKind.PEN}
                triggerLabel={groupTargetChipText(
                  formatPercent(props.view.group.assumptions.targetReturnInBasisPoints),
                )}
                triggerTone={ButtonTone.SECONDARY}
              />
            )}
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
      {props.view.list.totalCount === 0 ? (
        <ChangesStrip feed={props.view.feed} onChanged={props.onChanged} />
      ) : null}
      {props.view.list.totalCount > 0 ? (
        <>
          <TodaySummary view={props.view} />
          <ChangesStrip feed={props.view.feed} onChanged={props.onChanged} />
          {isPaused ? (
            <p className="pause-strip">
              <Icon kind={IconKind.PAUSE} />
              <strong>{copy.pausedTitle}</strong>
              <span className="pause-text">
                {copy.pausedText}. {copy.defaultsNotice}
              </span>
            </p>
          ) : null}
          <FilterBar
            filter={props.view.list.filter}
            groupId={props.groupId}
            listPath={listPath}
            ranges={props.view.list.ranges}
            search={
              <SearchField
                filter={props.view.list.filter}
                key={props.view.list.filter.district}
                listPath={listPath}
              />
            }
          />
          <LotResults
            hasItems={props.view.list.page.items.length > 0}
            isRefreshing={props.isRefreshing}
            list={list}
            listPath={listPath}
            onChanged={props.onChanged}
            view={shownView}
          />
        </>
      ) : (
        <EmptyState
          icon={IconKind.FILE_UP}
          text={copy.emptyOpportunities}
          title={props.view.group.name}
          tone={EmptyTone.QUIET}
        >
          <ButtonLink href={importPath(props.groupId)}>{copy.imports}</ButtonLink>
          <NewLotDialog groupId={props.groupId} triggerTone={ButtonTone.SECONDARY} />
        </EmptyState>
      )}
    </>
  );
}

function TodaySummary(props: ViewProps): ReactNode {
  const laterCount = (): number =>
    props.view.digest.worthwhile.filter((lot) => lot.laterStageNumber != null).length;
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.todaySummary}>
      <p className="today-line">
        {todayWorthwhileText(
          props.view.digest.worthwhile.length - laterCount(),
          laterCount(),
          props.view.digest.belowTargetCount,
        )}
      </p>
      {props.view.digest.auctions.length > 0 ? (
        <p className="today-auctions">
          {copy.todayAuctionsPrefix}{' '}
          {props.view.digest.auctions.map((auction, index) => (
            <Fragment key={contentKey(auction)}>
              {index > 0 ? <> · </> : null}
              <a href={lotPath(auction.opportunityId)}>{auction.address}</a>{' '}
              {formatShortDate(auction.startsOn)}
            </Fragment>
          ))}
        </p>
      ) : null}
    </Panel>
  );
}

function ChangesStrip(props: ChangesStripProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const latestImport = (): FeedEntry | null =>
    props.feed.find((entry) => entry.activity.kind === ActivityKind.LIST_IMPORTED) ?? null;
  const count = (key: string): string => String(latestImport()?.activity.detail[key] ?? 0);
  const alert =
    props.feed.find(
      (entry) => entry.activity.kind === ActivityKind.LOT_CHANGED && entry.opportunity != null,
    ) ?? null;
  return (
    <section aria-label={copy.activityTitle} className="changes">
      <div className="changes-strip">
        <div className="changes-summary">
          <span aria-hidden="true" className="changes-dot" />
          {alert?.opportunity == null ? null : (
            <span className="changes-alert">
              {changesAlertText(
                activityDetail(alert.activity),
                alert.opportunity.lot.sourceIdentifier,
              )}
            </span>
          )}
          {((entry) =>
            entry ? (
              <>
                <span className="changes-time">
                  {importedAtText(formatShortMoment(entry.activity.createdAt))}
                </span>
                <span className="changes-count">
                  <strong>{count('created')}</strong> {copy.changesNew}
                </span>
                <span className="changes-count">
                  <strong>{count('changed')}</strong> {copy.changesChanged}
                </span>
                <span className="changes-count">
                  <strong>{count('delisted')}</strong> {copy.changesDelisted}
                </span>
                <span className="changes-count" data-tone="loss">
                  <strong>{count('rejected')}</strong> {copy.changesRejected}
                </span>
              </>
            ) : null)(latestImport())}
        </div>
        <button
          aria-expanded={isOpen ? 'true' : 'false'}
          className="changes-open"
          onClick={() => setIsOpen(true)}
          type="button"
        >
          {copy.activityTitle}
          <Icon kind={IconKind.ARROW_RIGHT} />
        </button>
      </div>
      <Sheet isOpen={isOpen} onOpenChange={setIsOpen} title={copy.activityTitle}>
        <ActivityFeed feed={props.feed} onChanged={props.onChanged} />
      </Sheet>
    </section>
  );
}

function SearchField(props: SearchFieldProps): ReactNode {
  const navigate = useNavigate();
  const [text, setText] = useState(props.filter.district);
  const search = (district: string): void => {
    void navigate(props.listPath(listQuery({ ...props.filter, district }, FIRST_PAGE_NUMBER)));
  };
  return (
    <search className="search-field">
      <form
        className="search-form"
        onSubmit={(event) => {
          event.preventDefault();
          search(text.trim());
        }}
      >
        <input
          aria-label={copy.searchLots}
          name="district"
          onChange={(event) => setText(event.currentTarget.value)}
          placeholder={copy.searchLots}
          type="search"
          value={text}
        />
        {text.length === 0 ? null : (
          <Tooltip label={copy.clearSearch}>
            <button
              aria-label={copy.clearSearch}
              className="search-clear"
              onClick={() => {
                setText('');
                search('');
              }}
              type="button"
            >
              <Icon kind={IconKind.CLOSE} />
            </button>
          </Tooltip>
        )}
        <Tooltip label={copy.searchSubmit}>
          <button aria-label={copy.searchSubmit} className="search-submit" type="submit">
            <Icon kind={IconKind.SEARCH} />
          </button>
        </Tooltip>
      </form>
    </search>
  );
}

type LotResultsProps = {
  hasItems: boolean;
  isRefreshing: boolean;
  list: InfiniteList<OpportunityListItem>;
  listPath: (query: URLSearchParams) => string;
  onChanged: () => void;
  view: ListView;
};

type LotsContentProps = {
  groupId: string;
  isRefreshing: boolean;
  onChanged: () => void;
  view: GroupLotsView;
};

type ViewProps = {
  view: GroupLotsView;
};

type ChangesStripProps = {
  feed: readonly FeedEntry[];
  onChanged: () => void;
};

type SearchFieldProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
};

type LotListProps = {
  items: GroupLotsView['list']['page']['items'];
  onChanged: () => void;
  view: ListView;
};
