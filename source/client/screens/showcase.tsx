import type { JSX } from "@solidjs/web";
import { useLocation, useParams } from "@solidjs/router";
import { createMemo, createSignal, For, refresh, Show } from "solid-js";
import type { GroupLotsView } from "#source/contract/api.ts";
import { loadGroupLots } from "#source/client/api/groups.ts";
import { copy, lotCountText } from "#source/client/copy.ts";
import { filterChips } from "#source/client/filter-chips.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { Icon, IconKind } from "#source/client/parts/icon.tsx";
import { LotFilters, LotSort } from "#source/client/parts/lot-filters.tsx";
import { PageLinks } from "#source/client/parts/page-links.tsx";
import { ShowcaseCard } from "#source/client/parts/showcase-card.tsx";
import { groupLotsPath, showcasePath } from "#source/client/paths.ts";
import { listFilterFrom, listQuery } from "#source/contract/list-query.ts";

const FIRST_PAGE_NUMBER = 1;

enum ShowcaseLayout {
  GRID = "grid",
  LIST = "list",
}

export function ShowcaseScreen(): JSX.Element {
  const params = useParams();
  const location = useLocation();
  const groupId = createMemo(() => params["groupId"] ?? "");
  const view = createMemo(async () =>
    loadGroupLots(groupId(), new URLSearchParams(location.search)),
  );
  const reload = (): void => {
    refresh(view);
  };
  usePageTitle(() => view().group.name);
  return (
    <div class="showcase stack">
      <div class="heading-row">
        <h1>{view().group.name}</h1>
        <a
          class="button button-quiet"
          href={groupLotsPath(groupId(), new URLSearchParams(location.search))}
        >
          {copy.backToList}
        </a>
      </div>
      <p class="muted">{copy.showcaseNote}</p>
      <Show
        fallback={<p class="empty">{copy.emptyOpportunities}</p>}
        when={view().list.totalCount > 0}
      >
        <ShowcaseLots groupId={groupId()} list={view().list} onChanged={reload} />
      </Show>
    </div>
  );
}

function ShowcaseLots(props: ShowcaseLotsProps): JSX.Element {
  const [isFilterOpen, setFilterOpen] = createSignal(false);
  const [layout, setLayout] = createSignal(ShowcaseLayout.LIST);
  const listPath = (query: URLSearchParams): string =>
    showcasePath(props.groupId, query.toString());
  const resetPath = (): string =>
    listPath(
      listQuery(
        { ...listFilterFrom(new URLSearchParams()), order: props.list.filter.order },
        FIRST_PAGE_NUMBER,
      ),
    );
  const chips = createMemo(() => filterChips(props.list.filter));
  return (
    <div class="showcase-layout">
      <aside
        aria-label={copy.filterLots}
        class="showcase-filters"
        data-open={isFilterOpen() ? "true" : undefined}
        id="showcase-filters"
      >
        <LotFilters
          filter={props.list.filter}
          isSidebar
          listPath={listPath}
          ranges={props.list.ranges}
        />
      </aside>
      <section aria-labelledby="showcase-count" class="showcase-results">
        <div class="showcase-toolbar">
          <p class="showcase-count" id="showcase-count">
            {lotCountText(props.list.matchCount)}
          </p>
          <button
            aria-controls="showcase-filters"
            aria-expanded={isFilterOpen() ? "true" : "false"}
            class="pill-button filter-toggle"
            onClick={() => setFilterOpen(!isFilterOpen())}
            type="button"
          >
            <Icon kind={IconKind.FILTER} />
            {copy.filters}
          </button>
          <Show when={chips().length > 0}>
            <ul aria-label={copy.activeFilters} class="chip-row">
              <For each={chips()}>
                {(chip) => (
                  <li>
                    <a
                      aria-label={`${copy.removeFilter} ${chip.label}`}
                      class="chip"
                      href={listPath(listQuery(chip.remaining, FIRST_PAGE_NUMBER))}
                    >
                      {chip.label}
                      <Icon kind={IconKind.CLOSE} />
                    </a>
                  </li>
                )}
              </For>
            </ul>
            <a class="reset-link" href={resetPath()}>
              <Icon kind={IconKind.RESET} />
              {copy.resetFilters}
            </a>
          </Show>
          <div class="showcase-toolbar-end">
            <LotSort filter={props.list.filter} listPath={listPath} />
            <div aria-label={copy.layoutChoice} class="view-toggle" role="group">
              <button
                aria-label={copy.listLayout}
                aria-pressed={layout() === ShowcaseLayout.LIST ? "true" : "false"}
                class="icon-pill"
                onClick={() => setLayout(ShowcaseLayout.LIST)}
                type="button"
              >
                <Icon kind={IconKind.LIST} />
              </button>
              <button
                aria-label={copy.gridLayout}
                aria-pressed={layout() === ShowcaseLayout.GRID ? "true" : "false"}
                class="icon-pill"
                onClick={() => setLayout(ShowcaseLayout.GRID)}
                type="button"
              >
                <Icon kind={IconKind.GRID} />
              </button>
            </div>
          </div>
        </div>
        <Show
          fallback={<p class="empty">{copy.emptyFilteredLots}</p>}
          when={props.list.page.items.length > 0}
        >
          <ul class="showcase-list" data-layout={layout()}>
            <For each={props.list.page.items}>
              {(item) => <ShowcaseCard item={item} onChanged={props.onChanged} />}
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
      </section>
    </div>
  );
}

type ShowcaseLotsProps = {
  groupId: string;
  list: GroupLotsView["list"];
  onChanged: () => void;
};
