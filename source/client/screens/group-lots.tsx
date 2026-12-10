import type { JSX } from '@solidjs/web';
import { useLocation, useParams } from '@solidjs/router';
import { createMemo, For, refresh, Show } from 'solid-js';
import type { GroupLotsView } from '#source/contract/api.ts';
import { loadGroupLots } from '#source/client/api/groups.ts';
import { copy, filteredCountText } from '#source/client/copy.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ActivityFeed } from '#source/client/parts/activity-feed.tsx';
import { DigestPanel } from '#source/client/parts/digest-panel.tsx';
import { LotFilters, LotSort } from '#source/client/parts/lot-filters.tsx';
import { LotRow } from '#source/client/parts/lot-row.tsx';
import { PageLinks } from '#source/client/parts/page-links.tsx';
import { groupLotsPath, membersPath, newLotPath, showcasePath } from '#source/client/paths.ts';
import { isFiltering } from '#source/contract/list-query.ts';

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
  usePageTitle(() => view().group.name);
  return (
    <div class="split">
      <section aria-labelledby="opportunities-title" class="stack">
        <div class="heading-row">
          <h1 id="opportunities-title">{view().group.name}</h1>
          <div class="button-row">
            <a class="button button-quiet" href={showcasePath(groupId(), location.search)}>
              {copy.tryShowcase}
            </a>
            <a class="button button-quiet" href={newLotPath(groupId())}>
              {copy.addOpportunity}
            </a>
          </div>
        </div>
        <Show
          fallback={<p class="empty">{copy.emptyOpportunities}</p>}
          when={view().list.totalCount > 0}
        >
          <Show when={view().group.assumptions.targetReturnInBasisPoints == null}>
            <p class="notice">
              {copy.defaultsNotice} <a href={membersPath(groupId())}>{copy.openAssumptions}</a>
            </p>
          </Show>
          <DigestPanel digest={view().digest} />
          <FilteredLots groupId={groupId()} list={view().list} onChanged={reload} />
        </Show>
      </section>
      <ActivityFeed feed={view().feed} onChanged={reload} />
    </div>
  );
}

function FilteredLots(props: FilteredLotsProps): JSX.Element {
  const listPath = (query: URLSearchParams): string => groupLotsPath(props.groupId, query);
  return (
    <>
      <LotFilters
        filter={props.list.filter}
        isSidebar={false}
        listPath={listPath}
        ranges={props.list.ranges}
      />
      <LotSort filter={props.list.filter} listPath={listPath} />
      <Show when={isFiltering(props.list.filter)}>
        <p class="muted">{filteredCountText(props.list.matchCount, props.list.totalCount)}</p>
      </Show>
      <Show
        fallback={<p class="empty">{copy.emptyFilteredLots}</p>}
        when={props.list.page.items.length > 0}
      >
        <ul class="lots">
          <For each={props.list.page.items}>
            {(item) => <LotRow item={item} onChanged={props.onChanged} />}
          </For>
        </ul>
      </Show>
      <Show when={props.list.page.pageCount > 1}>
        <PageLinks
          filter={props.list.filter}
          listPath={listPath}
          pageCount={props.list.page.pageCount}
          pageNumber={props.list.page.pageNumber}
        />
      </Show>
    </>
  );
}

type FilteredLotsProps = {
  groupId: string;
  list: GroupLotsView['list'];
  onChanged: () => void;
};
