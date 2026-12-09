import { expect, test } from "vitest";
import type { ListFilter } from "#source/application/list-filter.ts";
import type { OpportunityListItem } from "#source/application/opportunities.ts";
import { moveCard } from "#source/application/board-moves.ts";
import {
  emptyListFilter,
  filterOpportunities,
  isFiltering,
} from "#source/application/list-filter.ts";
import { importLots } from "#source/application/list-import.ts";
import { listOpportunities } from "#source/application/opportunities.ts";
import { castVote } from "#source/application/votes.ts";
import { BoardColumn } from "#source/domain/board.ts";
import { DecisionSubject, VoteChoice } from "#source/domain/decision.ts";
import { PropertyKind } from "#source/domain/lot.ts";
import { groupWithPeople, sampleLot, testPorts } from "#tests/support/ports.ts";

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
