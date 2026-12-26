import type { ReactNode } from 'react';
import { useDeferredValue } from 'react';
import type { InfiniteList } from '#source/client/design-system/infinite-list';
import type { LotActionHandler } from '#source/client/features/lots/lot-actions';
import type { LotSelection } from '#source/client/features/lots/lot-list';
import type { GroupLotsView } from '#source/contract/api';
import type { ListFilter, ListedLot } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { ButtonLink, ButtonLook } from '#source/client/design-system/button';
import { EmptyState } from '#source/client/design-system/empty-state';
import { SearchIcon } from '#source/client/design-system/icon';
import { ListSentinel } from '#source/client/design-system/list-sentinel';
import { ListView } from '#source/client/design-system/view-preference';
import { RouteListSkeleton } from '#source/client/features/common/route-skeleton';
import { LotCards, LotTable } from '#source/client/features/lots/lot-list';
import { screenCopy } from '#source/client/texts/screen-copy';
import { emptySearchTitle } from '#source/client/texts/sentences';
import { listQuery } from '#source/contract/list-query';

const FIRST_SHOWN_COUNT = 12;

export function LotResults(props: LotResultsProps): ReactNode {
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

function firstShown(items: ReadonlyArray<ListedLot>): ReadonlyArray<ListedLot> {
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
    clearPath: listPath(listQuery({ ...filter, searchText: '' })),
    text: screenCopy.filter.emptySearchHelp,
    title: emptySearchTitle(filter.searchText),
  };
}

type EmptyResults = { clearLabel: string; clearPath: string; text: string; title: string };

type LoadedLotsProps = {
  isSelecting: boolean;
  list: InfiniteList<ListedLot>;
  onAction: LotActionHandler;
  selection: LotSelection;
  view: ListView;
};

type LotListProps = {
  items: GroupLotsView['list']['page']['items'];
  onAction: LotActionHandler;
  selection: LotSelection | null;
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
