import type { ListFilter } from "#source/application/list-filter.ts";
import { LotOrder } from "#source/application/list-filter.ts";
import { BoardColumn } from "#source/domain/board.ts";
import { PropertyKind } from "#source/domain/lot.ts";

export {
  emptyListFilter,
  isFiltering,
  LotOrder,
  lotOrderList,
} from "#source/application/list-filter.ts";

export enum ListQueryName {
  AWAITING_MY_VOTE = "awaitingMyVote",
  CITY = "city",
  COLUMN = "column",
  KIND = "kind",
  ORDER = "order",
  PAGE = "page",
}

const FIRST_PAGE_NUMBER = 1;
const CHECKED_VALUE = "true";

export function listQuery(filter: ListFilter, pageNumber: number): URLSearchParams {
  const query = new URLSearchParams();
  if (filter.column != null) {
    query.set(ListQueryName.COLUMN, filter.column);
  }
  if (filter.kind != null) {
    query.set(ListQueryName.KIND, filter.kind);
  }
  if (filter.city.trim().length > 0) {
    query.set(ListQueryName.CITY, filter.city);
  }
  if (filter.isAwaitingMyVote) {
    query.set(ListQueryName.AWAITING_MY_VOTE, CHECKED_VALUE);
  }
  if (filter.order !== LotOrder.VERDICT) {
    query.set(ListQueryName.ORDER, filter.order);
  }
  if (pageNumber > FIRST_PAGE_NUMBER) {
    query.set(ListQueryName.PAGE, String(pageNumber));
  }
  return query;
}

export function listFilterFrom(query: URLSearchParams): ListFilter {
  return {
    city: query.get(ListQueryName.CITY) ?? "",
    column: memberNamed(Object.values(BoardColumn), query.get(ListQueryName.COLUMN)),
    isAwaitingMyVote: query.get(ListQueryName.AWAITING_MY_VOTE) === CHECKED_VALUE,
    kind: memberNamed(Object.values(PropertyKind), query.get(ListQueryName.KIND)),
    order: memberNamed(Object.values(LotOrder), query.get(ListQueryName.ORDER)) ?? LotOrder.VERDICT,
  };
}

export function pageNumberFrom(query: URLSearchParams): number {
  return Number(query.get(ListQueryName.PAGE) ?? FIRST_PAGE_NUMBER) || FIRST_PAGE_NUMBER;
}

function memberNamed<T extends string>(members: readonly T[], text: string | null): T | null {
  return members.find((member) => member === text) ?? null;
}
