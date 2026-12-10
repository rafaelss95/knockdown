import type { JSX } from '@solidjs/web';
import { useLocation, useNavigate, useParams } from '@solidjs/router';
import { createMemo, createSignal, For, Loading, refresh, Show } from 'solid-js';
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
import { usePageTitle } from '#source/client/page-title.ts';
import { ActivityFeed } from '#source/client/parts/activity-feed.tsx';
import { ButtonLink, ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { EmptyState, EmptyTone } from '#source/client/parts/empty-state.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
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

export function GroupLotsScreen(): JSX.Element {
  const params = useParams();
  const location = useLocation();
  const groupId = createMemo(() => params['groupId'] ?? '');
  const view = createMemo(async () =>
    loadGroupLots(groupId(), new URLSearchParams(location.search)),
  );
  const reload = (): void => {
    refresh(view);
  };
  usePageTitle(() => copy.lots);
  return (
    <Loading
      fallback={
        <ScreenSkeleton
          columnCount={SKELETON_COLUMN_COUNT}
          rowCount={SKELETON_ROW_COUNT}
          variant={SkeletonVariant.TABLE}
        />
      }
    >
      <LotsContent groupId={groupId()} onChanged={reload} view={view()} />
    </Loading>
  );
}

function LotsContent(props: LotsContentProps): JSX.Element {
  const [listView, setListView] = createSignal(storedListView(LOTS_SCREEN));
  const chooseView = (chosen: ListView): void => {
    setListView(chosen);
    saveListView(LOTS_SCREEN, chosen);
  };
  const listPath = (query: URLSearchParams): string => groupLotsPath(props.groupId, query);
  const isPaused = (): boolean => props.view.group.assumptions.targetReturnInBasisPoints == null;
  const shownView = (): ListView => (isPhoneScreen() ? ListView.CARDS : listView());
  return (
    <>
      <PageHeader
        actions={
          <>
            <ViewToggle onChoose={chooseView} view={listView()} />
            <Show when={isPaused()}>
              <ButtonLink href={membersPath(props.groupId)} size={ButtonSize.SMALL}>
                {copy.saveGroupTarget}
              </ButtonLink>
            </Show>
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
      <Show when={props.view.list.totalCount === 0}>
        <ChangesStrip feed={props.view.feed} onChanged={props.onChanged} />
      </Show>
      <Show
        fallback={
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
        }
        when={props.view.list.totalCount > 0}
      >
        <TodaySummary view={props.view} />
        <ChangesStrip feed={props.view.feed} onChanged={props.onChanged} />
        <Show when={isPaused()}>
          <p class="pause-strip">
            <Icon kind={IconKind.PAUSE} />
            <strong>{copy.pausedTitle}</strong>
            <span class="pause-text">
              {copy.pausedText}. {copy.defaultsNotice}
            </span>
            <a href={membersPath(props.groupId)}>{copy.pausedLink}</a>
          </p>
        </Show>
        <FilterBar
          filter={props.view.list.filter}
          listPath={listPath}
          ranges={props.view.list.ranges}
        />
        <Show
          fallback={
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
          }
          when={props.view.list.page.items.length > 0}
        >
          <Show
            fallback={<LotCards items={props.view.list.page.items} onChanged={props.onChanged} />}
            when={shownView() === ListView.TABLE}
          >
            <LotTable items={props.view.list.page.items} onChanged={props.onChanged} />
          </Show>
        </Show>
        <div class="list-footer">
          <span>
            {shownLotsText(props.view.list.page.items.length, props.view.list.totalCount)}
          </span>
          <a href={newLotPath(props.groupId)}>{copy.addOpportunity}</a>
          <span class="list-note">{copy.listNote}</span>
        </div>
        <ShowMore filter={props.view.list.filter} listPath={listPath} view={props.view} />
      </Show>
    </>
  );
}

function TodaySummary(props: ViewProps): JSX.Element {
  const laterCount = (): number =>
    props.view.digest.worthwhile.filter((lot) => lot.laterStageNumber != null).length;
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.todaySummary}>
      <p class="today-line">
        {todayWorthwhileText(
          props.view.digest.worthwhile.length - laterCount(),
          laterCount(),
          props.view.digest.belowTargetCount,
        )}
      </p>
      <Show when={props.view.digest.auctions.length > 0}>
        <p class="today-auctions">
          {copy.todayAuctionsPrefix}{' '}
          <For each={props.view.digest.auctions}>
            {(auction, index) => (
              <>
                <Show when={index() > 0}> · </Show>
                <a href={lotPath(auction.opportunityId)}>{auction.address}</a>{' '}
                {formatShortDate(auction.startsOn)}
              </>
            )}
          </For>
        </p>
      </Show>
    </Panel>
  );
}

function ChangesStrip(props: ChangesStripProps): JSX.Element {
  const [isOpen, setOpen] = createSignal(false);
  const latestImport = (): FeedEntry | null =>
    props.feed.find((entry) => entry.activity.kind === ActivityKind.LIST_IMPORTED) ?? null;
  const count = (key: string): string => String(latestImport()?.activity.detail[key] ?? 0);
  return (
    <section aria-label={copy.activityTitle} class="changes">
      <div class="changes-strip">
        <div class="changes-summary">
          <span class="changes-title">
            <span aria-hidden="true" class="changes-dot" />
            {copy.activityTitle}
          </span>
          <Show when={latestImport()}>
            {(entry) => (
              <>
                <span class="changes-time">
                  {importedAtText(formatShortMoment(entry().activity.createdAt))}
                </span>
                <span class="changes-count">
                  <strong>{count('created')}</strong> {copy.changesNew}
                </span>
                <span class="changes-count">
                  <strong>{count('changed')}</strong> {copy.changesChanged}
                </span>
                <span class="changes-count">
                  <strong>{count('delisted')}</strong> {copy.changesDelisted}
                </span>
                <span class="changes-count" data-tone="loss">
                  <strong>{count('rejected')}</strong> {copy.changesRejected}
                </span>
              </>
            )}
          </Show>
        </div>
        <button
          aria-expanded={isOpen() ? 'true' : 'false'}
          class="changes-open"
          onClick={() => setOpen(!isOpen())}
          type="button"
        >
          {copy.changesOpen}
          <Icon kind={IconKind.ARROW_RIGHT} />
        </button>
      </div>
      <Show when={isOpen()}>
        <ActivityFeed feed={props.feed} onChanged={props.onChanged} />
      </Show>
    </section>
  );
}

function FilterBar(props: FilterBarProps): JSX.Element {
  return (
    <div class="filter-bar">
      <ul class="chip-row">
        <For each={filterChips(props.filter)}>
          {(chip) => (
            <li>
              <a
                aria-label={`${copy.removeFilter} ${chip.label}`}
                class="chip"
                data-state="active"
                href={props.listPath(listQuery(chip.remaining, FIRST_PAGE_NUMBER))}
              >
                {chip.label}
                <Icon kind={IconKind.CLOSE} />
              </a>
            </li>
          )}
        </For>
        <li>
          <details class="filter-sheet" open={false}>
            <summary class="chip">
              <Icon kind={IconKind.FILTER} />
              {copy.filters}
              <Icon kind={IconKind.CHEVRON_DOWN} />
            </summary>
            <div class="filter-panel">
              <div class="filter-panel-head">
                <h2 class="filter-panel-title">{copy.filters}</h2>
                <Show when={isFiltering(props.filter)}>
                  <a href={props.listPath(new URLSearchParams())}>{copy.clearAll}</a>
                </Show>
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

function SearchField(props: SearchFieldProps): JSX.Element {
  const navigate = useNavigate();
  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = form instanceof HTMLFormElement ? form.elements.namedItem('district') : null;
    const district = field instanceof HTMLInputElement ? field.value.trim() : '';
    navigate(props.listPath(listQuery({ ...props.filter, district }, FIRST_PAGE_NUMBER)));
  };
  return (
    <form class="search-field" onSubmit={submit} role="search">
      <Icon kind={IconKind.SEARCH} />
      <input
        aria-label={copy.searchLots}
        name="district"
        placeholder={copy.searchLots}
        type="search"
        value={props.filter.district}
      />
    </form>
  );
}

function ShowMore(props: ShowMoreProps): JSX.Element {
  const page = (): GroupLotsView['list']['page'] => props.view.list.page;
  const shownCount = (): number => (page().pageNumber - 1) * LOTS_PER_PAGE + page().items.length;
  return (
    <div class="show-more">
      <span>{showingLotsText(shownCount(), props.view.list.matchCount)}</span>
      <span class="show-more-actions">
        <Show when={page().pageNumber > 1}>
          <ButtonLink
            href={props.listPath(listQuery(props.filter, page().pageNumber - 1))}
            tone={ButtonTone.SECONDARY}
          >
            {copy.previousPage}
          </ButtonLink>
        </Show>
        <Show when={page().pageNumber < page().pageCount}>
          <ButtonLink href={props.listPath(listQuery(props.filter, page().pageNumber + 1))}>
            {copy.showMore}
          </ButtonLink>
        </Show>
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
