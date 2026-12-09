import { expect, test } from "vitest";
import type { Database } from "#source/adapters/database/database.ts";
import type { Person, Ports, PurchaseGroup } from "#source/application/ports.ts";
import type { Lot } from "#source/domain/lot.ts";
import { importLots } from "#source/application/list-import.ts";
import { openSearch, saveSearch } from "#source/application/people.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { LotField, LotSource } from "#source/domain/lot.ts";
import { countedDatabase, queriesOf } from "#tests/support/counted-database.ts";
import { groupWithPeople, sampleLot, testPorts } from "#tests/support/ports.ts";
import { sqliteDatabase } from "#tests/support/sqlite-database.ts";

const NEW_PRICE_IN_CENTS = 7_000_000;
const RECENT_ACTIVITY_COUNT = 20;
const FEW_LOT_COUNT = 2;
const MANY_LOT_COUNT = 7;
const LONG_DESCRIPTION_LENGTH = 400_000;
const LONG_LOT_COUNT = 3;
const REJECTED_ROW_COUNT = 2;

async function setup(database: Database = sqliteDatabase()): Promise<Setup> {
  const ports = testPorts(database);
  const { group, people } = await groupWithPeople(ports, ["owner@example.test"]);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError("missing owner");
  }
  return { group, owner, ports };
}

function numberedLots(lotCount: number, description: string = sampleLot().description): Lot[] {
  return Array.from({ length: lotCount }, (_, index) =>
    sampleLot({ description, sourceIdentifier: `lot-${String(index)}` }),
  );
}

async function importQueryCounts(lotCount: number): Promise<ImportQueryCounts> {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const { group, owner, ports } = await setup(database);
  const lots = numberedLots(lotCount);
  const changedLots = lots.map((lot) => ({ ...lot, priceInCents: NEW_PRICE_IN_CENTS }));
  const createdQueryCount = await queriesOf(counter, async () =>
    importLots(ports, owner, group.id, lots, "first.csv"),
  );
  const unchangedQueryCount = await queriesOf(counter, async () =>
    importLots(ports, owner, group.id, lots, "second.csv"),
  );
  const changedQueryCount = await queriesOf(counter, async () =>
    importLots(ports, owner, group.id, changedLots, "third.csv"),
  );
  const delistedQueryCount = await queriesOf(counter, async () =>
    importLots(ports, owner, group.id, [sampleLot({ sourceIdentifier: "other" })], "fourth.csv"),
  );
  return { changedQueryCount, createdQueryCount, delistedQueryCount, unchangedQueryCount };
}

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

test("logs the file, the states, and the rows the import could not read", async () => {
  const { group, owner, ports } = await setup();
  await importLots(
    ports,
    owner,
    group.id,
    [sampleLot({ sourceIdentifier: "rio", state: "RJ" }), sampleLot()],
    "lists.csv",
    REJECTED_ROW_COUNT,
  );
  const [latest] = await ports.activities.recent(group.id, 1);
  expect(latest).toMatchObject({
    detail: { origin: "lists.csv", rejected: REJECTED_ROW_COUNT, states: "RJ SE" },
    kind: ActivityKind.LIST_IMPORTED,
  });
});

test("keeps one opportunity for a lot listed twice in the same file", async () => {
  const { group, owner, ports } = await setup();
  const lot = sampleLot();
  const summary = await importLots(
    ports,
    owner,
    group.id,
    [lot, { ...lot, priceInCents: NEW_PRICE_IN_CENTS }],
    "list.csv",
  );
  expect(summary).toEqual({ changed: 1, created: 1, delisted: 0, skipped: 0, unchanged: 0 });
  const opportunities = await ports.opportunities.forGroup(group.id);
  expect(opportunities.map((opportunity) => opportunity.lot.priceInCents)).toEqual([
    NEW_PRICE_IN_CENTS,
  ]);
  const versions = await ports.opportunities.versions(opportunities[0]?.id ?? "");
  expect(versions.map((version) => version.changedFields)).toEqual([[], [LotField.PRICE]]);
});

test("writes nothing when an import fails partway", async () => {
  const database = sqliteDatabase();
  const failure = { isOn: false };
  const { group, owner, ports } = await setup({
    batch: async (statements) => database.batch(statements),
    prepare: (query) =>
      database.prepare(
        failure.isOn ? query.replace("INSERT INTO activities", "INSERT INTO absent_table") : query,
      ),
  });
  failure.isOn = true;
  await expect(
    importLots(ports, owner, group.id, numberedLots(FEW_LOT_COUNT), "list.csv"),
  ).rejects.toThrow("absent_table");
  failure.isOn = false;
  await expect(ports.opportunities.forGroup(group.id)).resolves.toEqual([]);
  await expect(ports.activities.recent(group.id, RECENT_ACTIVITY_COUNT)).resolves.toEqual([]);
});

test("imports lots whose rows do not fit in one statement", async () => {
  const { group, owner, ports } = await setup();
  const lots = numberedLots(LONG_LOT_COUNT, "a".repeat(LONG_DESCRIPTION_LENGTH));
  await importLots(ports, owner, group.id, lots, "list.csv");
  const opportunities = await ports.opportunities.forGroup(group.id);
  expect(opportunities.map((opportunity) => opportunity.lot)).toEqual(lots);
  for (const opportunity of opportunities) {
    const versions = await ports.opportunities.versions(opportunity.id);
    expect(versions.map((version) => version.lot)).toEqual([opportunity.lot]);
  }
});

test("imports a list in the same number of queries however many lots it has", async () => {
  const few = await importQueryCounts(FEW_LOT_COUNT);
  const many = await importQueryCounts(MANY_LOT_COUNT);
  expect(many).toEqual(few);
});

type ImportQueryCounts = {
  changedQueryCount: number;
  createdQueryCount: number;
  delistedQueryCount: number;
  unchangedQueryCount: number;
};

type Setup = {
  group: PurchaseGroup;
  owner: Person;
  ports: Ports;
};
