import { expect, test } from "vitest";
import type { ListFilter } from "#source/application/list-filter.ts";
import type { OpportunityListItem } from "#source/application/opportunities.ts";
import { moveCard } from "#source/application/board-moves.ts";
import {
  byVerdict,
  emptyListFilter,
  filterOpportunities,
  isFiltering,
  pageOf,
} from "#source/application/list-filter.ts";
import { importLots } from "#source/application/list-import.ts";
import { listOpportunities } from "#source/application/opportunities.ts";
import { castVote } from "#source/application/votes.ts";
import { BoardColumn } from "#source/domain/board.ts";
import { DecisionSubject, VoteChoice } from "#source/domain/decision.ts";
import { PropertyKind } from "#source/domain/lot.ts";
import { Verdict } from "#source/domain/verdict.ts";
import { groupWithPeople, sampleLot, testPorts } from "#tests/support/ports.ts";

const LONG_LIST_COUNT = 120;
const LOTS_PER_PAGE = 50;
const LAST_PAGE_NUMBER = 3;
const LATER_DAY_COUNT = 9;

async function listedLots(): Promise<OpportunityListItem[]> {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [
    "owner@example.test",
    "partner@example.test",
  ]);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError("missing owner");
  }
  await importLots(
    ports,
    owner,
    group.id,
    [
      sampleLot({ city: "Aracaju", kind: PropertyKind.APARTMENT, sourceIdentifier: "apartment" }),
      sampleLot({
        city: "Nossa Senhora do Socorro",
        kind: PropertyKind.HOUSE,
        sourceIdentifier: "house",
      }),
      sampleLot({ city: null, kind: PropertyKind.LAND, sourceIdentifier: "land" }),
    ],
    "list.csv",
  );
  const [apartment, , land] = await ports.opportunities.forGroup(group.id);
  await castVote(ports, owner, apartment?.id ?? "", DecisionSubject.TRIAGE, VoteChoice.FOR);
  await moveCard(ports, owner, land?.id ?? "", BoardColumn.IN_ANALYSIS, "");
  return listOpportunities(ports, owner, group.id);
}

function identifiers(items: readonly OpportunityListItem[]): string[] {
  return items.map((item) => item.opportunity.lot.sourceIdentifier);
}

test("keeps every lot when no filter is set", async () => {
  const items = await listedLots();
  expect(isFiltering(emptyListFilter())).toBe(false);
  expect(identifiers(filterOpportunities(items, emptyListFilter()))).toEqual([
    "apartment",
    "house",
    "land",
  ]);
});

test("filters the list by column, kind, city, and the lots waiting for my vote", async () => {
  const items = await listedLots();
  const filtered = (filter: Partial<ListFilter>): string[] =>
    identifiers(filterOpportunities(items, { ...emptyListFilter(), ...filter }));
  expect(filtered({ column: BoardColumn.IN_ANALYSIS })).toEqual(["land"]);
  expect(filtered({ kind: PropertyKind.HOUSE })).toEqual(["house"]);
  expect(filtered({ city: " socorro " })).toEqual(["house"]);
  expect(filtered({ city: "ARACAJU" })).toEqual(["apartment"]);
  expect(filtered({ isAwaitingMyVote: true })).toEqual(["house", "land"]);
  expect(filtered({ city: "socorro", kind: PropertyKind.LAND })).toEqual([]);
  expect(isFiltering({ ...emptyListFilter(), city: "  " })).toBe(false);
  expect(isFiltering({ ...emptyListFilter(), isAwaitingMyVote: true })).toBe(true);
});

test("splits a long list into pages of fifty and keeps the page inside the list", () => {
  const items = Array.from({ length: LONG_LIST_COUNT }, (_, index) => index);
  const first = pageOf(items, 1);
  const last = pageOf(items, LAST_PAGE_NUMBER);
  expect({ count: first.items.length, pageCount: first.pageCount }).toEqual({
    count: LOTS_PER_PAGE,
    pageCount: LAST_PAGE_NUMBER,
  });
  expect(last.items).toEqual(items.slice(LOTS_PER_PAGE * (LAST_PAGE_NUMBER - 1)));
  expect(pageOf(items, 0).pageNumber).toBe(1);
  expect(pageOf(items, LAST_PAGE_NUMBER + 1).pageNumber).toBe(LAST_PAGE_NUMBER);
  expect(pageOf([], 1)).toEqual({ items: [], pageCount: 1, pageNumber: 1 });
});

test("lists worthwhile lots first and losses last, then the nearest auction first", async () => {
  const items = await listedLots();
  const [apartment, house, land] = items;
  if (apartment == null || house == null || land == null) {
    return;
  }
  const judged = (item: OpportunityListItem, verdict: Verdict): OpportunityListItem => ({
    ...item,
    analysis: { ...item.analysis, judgment: { ...item.analysis.judgment, verdict } },
  });
  expect(
    identifiers(
      byVerdict([
        judged(apartment, Verdict.LOSS),
        judged(house, Verdict.INCOMPLETE),
        judged(land, Verdict.WORTHWHILE),
      ]),
    ),
  ).toEqual(["land", "house", "apartment"]);
  expect(identifiers(byVerdict(items))).toEqual(identifiers(items));
  const dated = (item: OpportunityListItem, dayCount: number): OpportunityListItem => ({
    ...item,
    analysis: {
      ...item.analysis,
      upcomingStage: {
        dayCount,
        minimumPriceInCents: null,
        stageNumber: 1,
        startsAt: null,
        startsOn: "2026-12-20",
      },
    },
  });
  expect(
    identifiers(byVerdict([house, dated(land, LATER_DAY_COUNT), dated(apartment, 1)])),
  ).toEqual(["apartment", "land", "house"]);
});
