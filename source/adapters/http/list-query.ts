import type { ListFilter } from "#source/application/list-filter.ts";
import { enumValue } from "#source/adapters/http/forms.ts";
import { BoardColumn } from "#source/domain/board.ts";
import { PropertyKind } from "#source/domain/lot.ts";

const FIRST_PAGE_NUMBER = 1;

export function listFilterFrom(url: URL): ListFilter {
  const query = url.searchParams;
  return {
    city: query.get("city") ?? "",
    column: enumValue(Object.values(BoardColumn), query.get("column") ?? ""),
    isAwaitingMyVote: query.get("awaitingMyVote") === "true",
    kind: enumValue(Object.values(PropertyKind), query.get("kind") ?? ""),
  };
}

export function pageNumberFrom(url: URL): number {
  return Number(url.searchParams.get("page") ?? FIRST_PAGE_NUMBER) || FIRST_PAGE_NUMBER;
}
