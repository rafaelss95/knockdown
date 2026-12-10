import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';
import type { ListFilter } from '#source/contract/shared.ts';
import { copy, pageText } from '#source/client/copy.ts';
import { listQuery } from '#source/contract/list-query.ts';

export function PageLinks(props: PageLinksProps): JSX.Element {
  const pageHref = (pageNumber: number): string =>
    props.listPath(listQuery(props.filter, pageNumber));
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
  listPath: (query: URLSearchParams) => string;
  pageCount: number;
  pageNumber: number;
};
