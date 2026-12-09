import { expect, test } from "vitest";
import {
  emptyListFilter,
  LotOrder,
  listFilterFrom,
  listQuery,
  pageNumberFrom,
} from "#source/contract/list-query.ts";
import { BoardColumn } from "#source/domain/board.ts";
import { PropertyKind } from "#source/domain/lot.ts";

const THIRD_PAGE_NUMBER = 3;

test("writes every filter and the page into the query and reads them back", () => {
  const filter = {
    city: "Aracaju",
    column: BoardColumn.IN_ANALYSIS,
    isAwaitingMyVote: true,
    kind: PropertyKind.HOUSE,
    order: LotOrder.AUCTION,
  };
  const query = listQuery(filter, THIRD_PAGE_NUMBER);
  expect(query.toString()).toBe(
    "column=in-analysis&kind=house&city=Aracaju&awaitingMyVote=true&order=auction&page=3",
  );
  expect(listFilterFrom(query)).toEqual(filter);
  expect(pageNumberFrom(query)).toBe(THIRD_PAGE_NUMBER);
});

test("leaves the empty filter and the first page out of the query", () => {
  expect(listQuery({ ...emptyListFilter(), city: "  " }, 1).toString()).toBe("");
  const unknown = new URLSearchParams("column=nowhere&kind=castle&order=random&page=none");
  expect(listFilterFrom(unknown)).toEqual(emptyListFilter());
  expect(pageNumberFrom(unknown)).toBe(1);
});
