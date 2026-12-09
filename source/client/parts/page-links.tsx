import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import type { ListFilter } from "#source/contract/shared.ts";
import { copy, pageText } from "#source/client/copy.ts";
import { groupLotsPath } from "#source/client/paths.ts";
import { listQuery } from "#source/contract/list-query.ts";

export function PageLinks(props: PageLinksProps): JSX.Element {
  const pageHref = (pageNumber: number): string =>
    groupLotsPath(props.groupId, listQuery(props.filter, pageNumber));
  return (
    <nav aria-label={copy.pages} class="heading-row">
      <Show when={props.pageNumber > 1}>
        <a class="button button-quiet" href={pageHref(props.pageNumber - 1)}>
          {copy.previousPage}
        </a>
      </Show>
      <span class="muted">{pageText(props.pageNumber, props.pageCount)}</span>
      <Show when={props.pageNumber < props.pageCount}>
        <a class="button button-quiet" href={pageHref(props.pageNumber + 1)}>
          {copy.nextPage}
        </a>
      </Show>
    </nav>
  );
}

type PageLinksProps = {
  filter: ListFilter;
  groupId: string;
  pageCount: number;
  pageNumber: number;
};
