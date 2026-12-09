import { expect, test } from "vitest";
import type { Person, Ports, PurchaseGroup } from "#source/application/ports.ts";
import { AbsentResourceError } from "#source/application/absent-resource-error.ts";
import { moveCard } from "#source/application/board-moves.ts";
import {
  createOpportunity,
  importLots,
  listOpportunities,
  updateDocuments,
} from "#source/application/opportunities.ts";
import { openSearch, saveSearch } from "#source/application/people.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { BoardColumn } from "#source/domain/board.ts";
import { LotField, LotSource } from "#source/domain/lot.ts";
import { groupWithPeople, sampleLot, testPorts } from "#tests/support/ports.ts";

const NEW_PRICE_IN_CENTS = 7_000_000;
const NOTICE_LINK = "https://example.test/notice.pdf";
const RECORD_LINK = "https://example.test/record.pdf";
const RECENT_ACTIVITY_COUNT = 20;

async function setup(): Promise<Setup> {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [
    "owner@example.test",
    "partner@example.test",
  ]);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError("missing owner");
  }
  return { group, owner, ports };
}

test("creates a manual opportunity once and keeps its first version", async () => {
  const { group, owner, ports } = await setup();
  const lot = sampleLot({ source: LotSource.MANUAL, sourceIdentifier: "auctioneer-42" });
  const links = { noticeLink: ` ${NOTICE_LINK} `, propertyRecordLink: "" };
  const opportunity = await createOpportunity(ports, owner, group.id, lot, links);
  expect(opportunity).toMatchObject({
    boardColumn: BoardColumn.DISCOVERED,
    noticeLink: NOTICE_LINK,
  });
  await expect(ports.opportunities.versions(opportunity.id)).resolves.toMatchObject([
    { changedFields: [], origin: "manual" },
  ]);
  await expect(createOpportunity(ports, owner, group.id, lot, links)).rejects.toThrow(
    ValidationError,
  );
});

test("imports a list, skips lots outside the search, and records changes as versions", async () => {
  const { group, owner, ports } = await setup();
  await saveSearch(ports, owner, group.id, { ...openSearch(), cities: ["Aracaju"] });
  const inside = sampleLot();
  const outside = sampleLot({ city: "Lagarto", sourceIdentifier: "8444400000001" });
  const first = await importLots(ports, owner, group.id, [inside, outside], "list-se.csv");
  const repeated = await importLots(ports, owner, group.id, [inside, outside], "list-se.csv");
  const changed = await importLots(
    ports,
    owner,
    group.id,
    [{ ...inside, priceInCents: NEW_PRICE_IN_CENTS }],
    "list-se-2.csv",
  );
  expect({ changed, first, repeated }).toEqual({
    changed: { changed: 1, created: 0, delisted: 0, skipped: 0, unchanged: 0 },
    first: { changed: 0, created: 1, delisted: 0, skipped: 1, unchanged: 0 },
    repeated: { changed: 0, created: 0, delisted: 0, skipped: 1, unchanged: 1 },
  });
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  expect(opportunity?.lot.priceInCents).toBe(NEW_PRICE_IN_CENTS);
  const versions = await ports.opportunities.versions(opportunity?.id ?? "");
  expect(versions.map((version) => version.changedFields)).toEqual([[], [LotField.PRICE]]);
  const activities = await ports.activities.recent(group.id, RECENT_ACTIVITY_COUNT);
  const kinds = activities.map((activity) => activity.kind);
  expect(kinds).toContain(ActivityKind.LOT_CHANGED);
  expect(kinds).toContain(ActivityKind.LIST_IMPORTED);
});

test("marks a lot missing from a later list of the same state and restores it when it returns", async () => {
  const { group, owner, ports } = await setup();
  const lot = sampleLot();
  await importLots(ports, owner, group.id, [lot], "first.csv");
  const other = sampleLot({ sourceIdentifier: "8444400000002" });
  const later = await importLots(ports, owner, group.id, [other], "second.csv");
  expect(later.delisted).toBe(1);
  await expect(
    ports.opportunities.findBySource(group.id, LotSource.CAIXA, lot.sourceIdentifier),
  ).resolves.toMatchObject({ isInLatestList: false });
  await importLots(ports, owner, group.id, [lot, other], "third.csv");
  await expect(
    ports.opportunities.findBySource(group.id, LotSource.CAIXA, lot.sourceIdentifier),
  ).resolves.toMatchObject({ isInLatestList: true });
});

test("lists opportunities with their analysis and triage", async () => {
  const { group, owner, ports } = await setup();
  await importLots(ports, owner, group.id, [sampleLot()], "list.csv");
  const [item] = await listOpportunities(ports, owner, group.id);
  expect(item?.myTriageChoice).toBeNull();
  const people = await ports.groups.members(group.id);
  expect(item?.triage.pendingPersonIds).toEqual(people.map((person) => person.id));
  expect(item?.analysis.bidInCents).toBe(sampleLot().priceInCents);
});

test("moves a card by hand only with a reason when it goes back or out", async () => {
  const { group, owner, ports } = await setup();
  await importLots(ports, owner, group.id, [sampleLot()], "list.csv");
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? "";
  await expect(moveCard(ports, owner, id, BoardColumn.DISCARDED, " ")).rejects.toThrow(
    ValidationError,
  );
  const moved = await moveCard(ports, owner, id, BoardColumn.DISCARDED, "Too far from the center");
  expect(moved.boardColumn).toBe(BoardColumn.DISCARDED);
  await expect(moveCard(ports, owner, "missing", BoardColumn.WON, "")).rejects.toThrow(
    AbsentResourceError,
  );
});

test("records the document links and moves an analyzed card to diligence", async () => {
  const { group, owner, ports } = await setup();
  await importLots(ports, owner, group.id, [sampleLot()], "list.csv");
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? "";
  await moveCard(ports, owner, id, BoardColumn.IN_ANALYSIS, "");
  const updated = await updateDocuments(ports, owner, id, {
    noticeLink: NOTICE_LINK,
    propertyRecordLink: RECORD_LINK,
    sourceLink: " https://example.test/lot ",
  });
  expect(updated.boardColumn).toBe(BoardColumn.DILIGENCE);
  expect(updated.lot.link).toBe("https://example.test/lot");
});

type Setup = {
  group: PurchaseGroup;
  owner: Person;
  ports: Ports;
};
