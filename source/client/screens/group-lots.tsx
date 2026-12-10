import type { ReactNode } from 'react';
import { Fragment, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import type { GroupLotsView } from '#source/contract/api.ts';
import type { FeedEntry, ListFilter } from '#source/contract/shared.ts';
import { loadGroupLots } from '#source/client/api/groups.ts';
import {
  copy,
  importedAtText,
  lotsSummaryText,
  showingLotsText,
  shownLotsText,
  todayWorthwhileText,
} from '#source/client/copy.ts';
import { filterChips } from '#source/client/filter-chips.ts';
import { formatShortDate, formatShortMoment } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ActivityFeed } from '#source/client/parts/activity-feed.tsx';
import { ButtonLink, ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { LotFilters, LotSort } from '#source/client/parts/lot-filters.tsx';
import { LotCards, LotTable } from '#source/client/parts/lot-list.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { Panel, PanelStyle } from '#source/client/parts/panel.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { ViewToggle } from '#source/client/parts/view-toggle.tsx';
import {
  groupLotsPath,
  importPath,
  lotPath,
  membersPath,
  newLotPath,
} from '#source/client/paths.ts';
import {
  isPhoneScreen,
  ListView,
  saveListView,
  storedListView,
} from '#source/client/view-preference.ts';
import { isFiltering, listQuery } from '#source/contract/list-query.ts';
import { ActivityKind } from '#source/contract/shared.ts';

const LOTS_SCREEN = 'lots';
const LOTS_PER_PAGE = 50;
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
      {(view) => <LotsContent groupId={groupId} onChanged={handleChanged} view={view} />}
    </Loaded>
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
  const shownView: ListView = isPhoneScreen() ? ListView.CARDS : listView;
  return (
    <>
      <PageHeader
        actions={
          <>
            <ViewToggle onChoose={chooseView} view={listView} />
            {isPaused ? (
              <ButtonLink href={membersPath(props.groupId)} size={ButtonSize.SMALL}>
                {copy.saveGroupTarget}
              </ButtonLink>
            ) : null}
            <SearchField filter={props.view.list.filter} listPath={listPath} />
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
              <a href={membersPath(props.groupId)}>{copy.pausedLink}</a>
            </p>
          ) : null}
          <FilterBar
            filter={props.view.list.filter}
            listPath={listPath}
            ranges={props.view.list.ranges}
          />
          {props.view.list.page.items.length > 0 ? (
            <LotList
              items={props.view.list.page.items}
              onChanged={props.onChanged}
              view={shownView}
            />
          ) : (
            <EmptyState
              icon={IconKind.SEARCH}
              text={copy.emptyFilteredLots}
              title={copy.lots}
              tone={EmptyTone.QUIET}
            >
              <ButtonLink href={listPath(new URLSearchParams())} tone={ButtonTone.SECONDARY}>
                {copy.clearAll}
              </ButtonLink>
            </EmptyState>
          )}
          <div className="list-footer">
            <span>
              {shownLotsText(props.view.list.page.items.length, props.view.list.totalCount)}
            </span>
            <a href={newLotPath(props.groupId)}>{copy.addOpportunity}</a>
            <span className="list-note">{copy.listNote}</span>
          </div>
          <ShowMore filter={props.view.list.filter} listPath={listPath} view={props.view} />
        </>
      ) : (
        <EmptyState
          icon={IconKind.FILE_UP}
          text={copy.emptyOpportunities}
          title={props.view.group.name}
          tone={EmptyTone.QUIET}
        >
          <ButtonLink href={importPath(props.groupId)}>{copy.imports}</ButtonLink>
          <ButtonLink href={newLotPath(props.groupId)} tone={ButtonTone.SECONDARY}>
            {copy.addOpportunity}
          </ButtonLink>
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
  return (
    <section aria-label={copy.activityTitle} className="changes">
      <div className="changes-strip">
        <div className="changes-summary">
          <span className="changes-title">
            <span aria-hidden="true" className="changes-dot" />
            {copy.activityTitle}
          </span>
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
          onClick={() => setIsOpen(!isOpen)}
          type="button"
        >
          {copy.changesOpen}
          <Icon kind={IconKind.ARROW_RIGHT} />
        </button>
      </div>
      {isOpen ? <ActivityFeed feed={props.feed} onChanged={props.onChanged} /> : null}
    </section>
  );
}

function FilterBar(props: FilterBarProps): ReactNode {
  return (
    <div className="filter-bar">
      <ul className="chip-row">
        {filterChips(props.filter).map((chip) => (
          <li key={chip.label}>
            <a
              aria-label={`${copy.removeFilter} ${chip.label}`}
              className="chip"
              data-state="active"
              href={props.listPath(listQuery(chip.remaining, FIRST_PAGE_NUMBER))}
            >
              {chip.label}
              <Icon kind={IconKind.CLOSE} />
            </a>
          </li>
        ))}
        <li>
          <details className="filter-sheet" open={false}>
            <summary className="chip">
              <Icon kind={IconKind.FILTER} />
              {copy.filters}
              <Icon kind={IconKind.CHEVRON_DOWN} />
            </summary>
            <div className="filter-panel">
              <div className="filter-panel-head">
                <h2 className="filter-panel-title">{copy.filters}</h2>
                {isFiltering(props.filter) ? (
                  <a href={props.listPath(new URLSearchParams())}>{copy.clearAll}</a>
                ) : null}
              </div>
              <LotFilters
                filter={props.filter}
                isSidebar
                listPath={props.listPath}
                ranges={props.ranges}
              />
            </div>
          </details>
        </li>
      </ul>
      <LotSort filter={props.filter} listPath={props.listPath} />
    </div>
  );
}

function SearchField(props: SearchFieldProps): ReactNode {
  const navigate = useNavigate();
  const submit = (event: FormSubmit): void => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem('district');
    const district = field instanceof HTMLInputElement ? field.value.trim() : '';
    void navigate(props.listPath(listQuery({ ...props.filter, district }, FIRST_PAGE_NUMBER)));
  };
  return (
    <search className="search-field">
      <form className="search-form" onSubmit={submit}>
        <Icon kind={IconKind.SEARCH} />
        <input
          aria-label={copy.searchLots}
          defaultValue={props.filter.district}
          name="district"
          placeholder={copy.searchLots}
          type="search"
        />
      </form>
    </search>
  );
}

function ShowMore(props: ShowMoreProps): ReactNode {
  const page = (): GroupLotsView['list']['page'] => props.view.list.page;
  const shownCount = (): number => (page().pageNumber - 1) * LOTS_PER_PAGE + page().items.length;
  return (
    <div className="show-more">
      <span>{showingLotsText(shownCount(), props.view.list.matchCount)}</span>
      <span className="show-more-actions">
        {page().pageNumber > 1 ? (
          <ButtonLink
            href={props.listPath(listQuery(props.filter, page().pageNumber - 1))}
            tone={ButtonTone.SECONDARY}
          >
            {copy.previousPage}
          </ButtonLink>
        ) : null}
        {page().pageNumber < page().pageCount ? (
          <ButtonLink href={props.listPath(listQuery(props.filter, page().pageNumber + 1))}>
            {copy.showMore}
          </ButtonLink>
        ) : null}
      </span>
    </div>
  );
}

type LotsContentProps = {
  groupId: string;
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

type FilterBarProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
  ranges: GroupLotsView['list']['ranges'];
};

type SearchFieldProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
};

type ShowMoreProps = {
  filter: ListFilter;
  listPath: (query: URLSearchParams) => string;
  view: GroupLotsView;
};

type LotListProps = {
  items: GroupLotsView['list']['page']['items'];
  onChanged: () => void;
  view: ListView;
};
