import { expect, test } from 'vitest';
import type { Database } from '#source/adapters/database/database';
import type { ImportSummary } from '#source/application/list-import';
import type { Activity, Person, Ports, PurchaseGroup } from '#source/application/ports';
import type { Lot } from '#source/domain/lot';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { finishListImport, importListPart, importLots } from '#source/application/list-import';
import { openSearch, saveSearch, signIn } from '#source/application/people';
import { ActivityKind } from '#source/domain/activity';
import { LotField, LotSource } from '#source/domain/lot';
import { countedDatabase, queriesOf } from '#tests/support/counted-database';
import { coastCity, sampleCity } from '#tests/support/fake';
import { ownerGroup } from '#tests/support/lot-setup';
import { sampleLot, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const NEW_PRICE_IN_CENTS = 7_000_000;
const RECENT_ACTIVITY_COUNT = 20;
const FEW_LOT_COUNT = 2;
const MANY_LOT_COUNT = 7;
const LONG_DESCRIPTION_LENGTH = 400_000;
const LONG_LOT_COUNT = 3;
const REJECTED_ROW_COUNT = 2;
const PART_LOT_COUNT = 2;
const SECOND_LIST_KNOWN_COUNT = 3;
const PART_QUERY_COUNT = 7;
const FINISH_QUERY_COUNT = 4;

async function setup(database: Database = sqliteDatabase()): Promise<Setup> {
  const ports = testPorts(database);
  const { group, owner } = await ownerGroup(ports);
  return { group, owner, ports };
}

function numberedLots(lotCount: number, description: string = sampleLot().description): Lot[] {
  return Array.from({ length: lotCount }, (_, index) =>
    sampleLot({ description, sourceIdentifier: `lot-${String(index)}` }),
  );
}

async function refuseGroupRead(): Promise<never> {
  throw new Error('a part read the whole group');
}

function addedSummaries(one: ImportSummary, other: ImportSummary): ImportSummary {
  return {
    changed: one.changed + other.changed,
    created: one.created + other.created,
    delisted: one.delisted + other.delisted,
    skipped: one.skipped + other.skipped,
    unchanged: one.unchanged + other.unchanged,
  };
}

async function importInParts(
  { group, owner, ports }: Setup,
  lots: readonly Lot[],
  origin: string,
): Promise<ImportSummary> {
  let summary: ImportSummary = { changed: 0, created: 0, delisted: 0, skipped: 0, unchanged: 0 };
  for (let start = 0; start < lots.length; start += PART_LOT_COUNT) {
    const part = lots.slice(start, start + PART_LOT_COUNT);
    summary = addedSummaries(summary, await importListPart(ports, owner, group.id, part, origin));
  }
  return finishListImport(ports, owner, group.id, {
    fileId: '',
    listedIdentifiers: lots.map((lot) => lot.sourceIdentifier),
    origin,
    rejectedRowCount: REJECTED_ROW_COUNT,
    states: lots.map((lot) => lot.state),
    summary,
  });
}

async function groupRecords({ group, ports }: Setup): Promise<GroupRecords> {
  const opportunities = await ports.opportunities.forGroup(group.id);
  const lots: ImportedLot[] = [];
  for (const opportunity of opportunities) {
    const versions = await ports.opportunities.versions(opportunity.id);
    lots.push({
      changedFields: versions.map((version) => version.changedFields),
      isInLatestList: opportunity.isInLatestList,
      lot: opportunity.lot,
    });
  }
  const activities = await ports.activities.recent(group.id, RECENT_ACTIVITY_COUNT);
  return {
    activities: activities.map((activity) => ({ detail: activity.detail, kind: activity.kind })),
    lots: lots.toSorted((one, other) =>
      one.lot.sourceIdentifier.localeCompare(other.lot.sourceIdentifier),
    ),
  };
}

async function importQueryCounts(lotCount: number): Promise<ImportQueryCounts> {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const { group, owner, ports } = await setup(database);
  const lots = numberedLots(lotCount);
  const changedLots = lots.map((lot) => ({ ...lot, priceInCents: NEW_PRICE_IN_CENTS }));
  const createdQueryCount = await queriesOf(counter, async () =>
    importLots(ports, owner, group.id, lots, 'first.csv'),
  );
  const unchangedQueryCount = await queriesOf(counter, async () =>
    importLots(ports, owner, group.id, lots, 'second.csv'),
  );
  const changedQueryCount = await queriesOf(counter, async () =>
    importLots(ports, owner, group.id, changedLots, 'third.csv'),
  );
  const delistedQueryCount = await queriesOf(counter, async () =>
    importLots(ports, owner, group.id, [sampleLot({ sourceIdentifier: 'other' })], 'fourth.csv'),
  );
  return { changedQueryCount, createdQueryCount, delistedQueryCount, unchangedQueryCount };
}

async function firstListed(): Promise<FirstListed> {
  const { group, owner, ports } = await setup();
  const lot = sampleLot();
  await importLots(ports, owner, group.id, [lot], 'first.csv');
  return { group, lot, other: sampleLot({ sourceIdentifier: '2000000000002' }), owner, ports };
}
test('imports a list, skips lots outside the search, and records changes as versions', async () => {
  const { group, owner, ports } = await setup();
  await saveSearch(ports, owner, group.id, { ...openSearch(), cities: [sampleCity] });
  const inside = sampleLot();
  const outside = sampleLot({ city: coastCity, sourceIdentifier: '2000000000001' });
  const first = await importLots(ports, owner, group.id, [inside, outside], 'list-to.csv');
  const repeated = await importLots(ports, owner, group.id, [inside, outside], 'list-to.csv');
  const changed = await importLots(
    ports,
    owner,
    group.id,
    [{ ...inside, priceInCents: NEW_PRICE_IN_CENTS }],
    'list-to-2.csv',
  );
  expect({ changed, first, repeated }).toEqual({
    changed: { changed: 1, created: 0, delisted: 0, skipped: 0, unchanged: 0 },
    first: { changed: 0, created: 1, delisted: 0, skipped: 1, unchanged: 0 },
    repeated: { changed: 0, created: 0, delisted: 0, skipped: 1, unchanged: 1 },
  });
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  expect(opportunity?.lot.priceInCents).toBe(NEW_PRICE_IN_CENTS);
  const versions = await ports.opportunities.versions(opportunity?.id ?? '');
  expect(versions.map((version) => version.changedFields)).toEqual([[], [LotField.PRICE]]);
  const activities = await ports.activities.recent(group.id, RECENT_ACTIVITY_COUNT);
  const kinds = activities.map((activity) => activity.kind);
  expect(kinds).toContain(ActivityKind.LOT_CHANGED);
  expect(kinds).toContain(ActivityKind.LIST_IMPORTED);
});

test('marks a lot missing from a later list of the same state and restores it when it returns', async () => {
  const { group, lot, other, owner, ports } = await firstListed();
  const later = await importLots(ports, owner, group.id, [other], 'second.csv');
  expect(later.delisted).toBe(1);
  await expect(
    ports.opportunities.findBySource(group.id, LotSource.CAIXA, lot.sourceIdentifier),
  ).resolves.toMatchObject({ isInLatestList: false });
  await importLots(ports, owner, group.id, [lot, other], 'third.csv');
  await expect(
    ports.opportunities.findBySource(group.id, LotSource.CAIXA, lot.sourceIdentifier),
  ).resolves.toMatchObject({ isInLatestList: true });
});

test('logs the file, the states, and the rows the import could not read', async () => {
  const { group, owner, ports } = await setup();
  await importLots(
    ports,
    owner,
    group.id,
    [sampleLot({ sourceIdentifier: 'rio', state: 'RJ' }), sampleLot()],
    'lists.csv',
    REJECTED_ROW_COUNT,
  );
  const [latest] = await ports.activities.recent(group.id, 1);
  expect(latest).toMatchObject({
    detail: { origin: 'lists.csv', rejected: REJECTED_ROW_COUNT, states: 'RJ TO' },
    kind: ActivityKind.LIST_IMPORTED,
  });
});

test('keeps one opportunity for a lot listed twice in the same file', async () => {
  const { group, owner, ports } = await setup();
  const lot = sampleLot();
  const summary = await importLots(
    ports,
    owner,
    group.id,
    [lot, { ...lot, priceInCents: NEW_PRICE_IN_CENTS }],
    'list.csv',
  );
  expect(summary).toEqual({ changed: 1, created: 1, delisted: 0, skipped: 0, unchanged: 0 });
  const opportunities = await ports.opportunities.forGroup(group.id);
  expect(opportunities.map((opportunity) => opportunity.lot.priceInCents)).toEqual([
    NEW_PRICE_IN_CENTS,
  ]);
  const versions = await ports.opportunities.versions(opportunities[0]?.id ?? '');
  expect(versions.map((version) => version.changedFields)).toEqual([[], [LotField.PRICE]]);
});

test('writes nothing when an import fails partway', async () => {
  const database = sqliteDatabase();
  const failure = { isOn: false };
  const { group, owner, ports } = await setup({
    batch: async (statements) => database.batch(statements),
    prepare: (query) =>
      database.prepare(
        failure.isOn ? query.replace('INSERT INTO activities', 'INSERT INTO absent_table') : query,
      ),
  });
  failure.isOn = true;
  await expect(
    importLots(ports, owner, group.id, numberedLots(FEW_LOT_COUNT), 'list.csv'),
  ).rejects.toThrow('absent_table');
  failure.isOn = false;
  await expect(ports.opportunities.forGroup(group.id)).resolves.toEqual([]);
  await expect(ports.activities.recent(group.id, RECENT_ACTIVITY_COUNT)).resolves.toEqual([]);
});

test('imports lots whose rows do not fit in one statement', async () => {
  const { group, owner, ports } = await setup();
  const lots = numberedLots(LONG_LOT_COUNT, 'a'.repeat(LONG_DESCRIPTION_LENGTH));
  await importLots(ports, owner, group.id, lots, 'list.csv');
  const opportunities = await ports.opportunities.forGroup(group.id);
  expect(opportunities.map((opportunity) => opportunity.lot)).toEqual(lots);
  for (const opportunity of opportunities) {
    const versions = await ports.opportunities.versions(opportunity.id);
    expect(versions.map((version) => version.lot)).toEqual([opportunity.lot]);
  }
});

test('imports a list in parts with the same result as one import', async () => {
  const whole = await setup();
  const parted = await setup();
  for (const { group, owner, ports } of [whole, parted]) {
    await saveSearch(ports, owner, group.id, { ...openSearch(), cities: [sampleCity] });
  }
  const repriced = sampleLot({ sourceIdentifier: '2000000000001' });
  const kept = sampleLot({ sourceIdentifier: '2000000000002' });
  const dropped = sampleLot({ sourceIdentifier: '2000000000003' });
  const outside = sampleLot({ city: coastCity, sourceIdentifier: '2000000000004' });
  const otherState = sampleLot({ sourceIdentifier: '2000000000005', state: 'PI' });
  const added = sampleLot({ sourceIdentifier: '2000000000006' });
  const firstList = [repriced, kept, dropped, outside, otherState];
  const secondList = [{ ...repriced, priceInCents: NEW_PRICE_IN_CENTS }, kept, outside, added];
  const wholeSummaries: ImportSummary[] = [];
  const partedSummaries: ImportSummary[] = [];
  for (const list of [firstList, secondList, secondList]) {
    wholeSummaries.push(
      await importLots(
        whole.ports,
        whole.owner,
        whole.group.id,
        list,
        'list.csv',
        REJECTED_ROW_COUNT,
      ),
    );
    partedSummaries.push(await importInParts(parted, list, 'list.csv'));
  }
  expect(partedSummaries).toEqual(wholeSummaries);
  expect(wholeSummaries.slice(1)).toEqual([
    { changed: 1, created: 1, delisted: 1, skipped: 1, unchanged: 1 },
    { changed: 0, created: 0, delisted: 0, skipped: 1, unchanged: SECOND_LIST_KNOWN_COUNT },
  ]);
  await expect(groupRecords(parted)).resolves.toEqual(await groupRecords(whole));
});

test('leaves the list flags and the list activity to the end of an import in parts', async () => {
  const { group, lot, other, owner, ports } = await firstListed();
  const summary = await importListPart(ports, owner, group.id, [other], 'second.csv');
  expect(summary).toEqual({ changed: 0, created: 1, delisted: 0, skipped: 0, unchanged: 0 });
  await expect(
    ports.opportunities.findBySource(group.id, LotSource.CAIXA, lot.sourceIdentifier),
  ).resolves.toMatchObject({ isInLatestList: true });
  const [latest] = await ports.activities.recent(group.id, 1);
  expect(latest?.kind).toBe(ActivityKind.LOT_CREATED);
});

test('reads only the lots of a part, never the whole group', async () => {
  const { group, owner, ports } = await setup();
  await importLots(ports, owner, group.id, numberedLots(MANY_LOT_COUNT), 'first.csv');
  const guarded: Ports = {
    ...ports,
    lotFields: { ...ports.lotFields, forGroup: refuseGroupRead },
    opportunities: {
      ...ports.opportunities,
      forGroup: refuseGroupRead,
      versionsForGroup: refuseGroupRead,
    },
  };
  const changed = Array.from({ length: FEW_LOT_COUNT }, (_, index) =>
    sampleLot({ priceInCents: NEW_PRICE_IN_CENTS, sourceIdentifier: `lot-${String(index)}` }),
  );
  await expect(importListPart(guarded, owner, group.id, changed, 'second.csv')).resolves.toEqual({
    changed: FEW_LOT_COUNT,
    created: 0,
    delisted: 0,
    skipped: 0,
    unchanged: 0,
  });
});

test('refuses a part or the end of an import from a person outside the group', async () => {
  const { group, ports } = await setup();
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(
    importListPart(ports, stranger, group.id, [sampleLot()], 'list.csv'),
  ).rejects.toBeInstanceOf(AbsentResourceError);
  await expect(
    finishListImport(ports, stranger, group.id, {
      fileId: '',
      listedIdentifiers: [],
      origin: 'list.csv',
      rejectedRowCount: 0,
      states: ['TO'],
      summary: { changed: 0, created: 0, delisted: 0, skipped: 0, unchanged: 0 },
    }),
  ).rejects.toBeInstanceOf(AbsentResourceError);
});

test('imports a part and ends a list in the same number of queries however many lots they have', async () => {
  const counts: number[][] = [];
  for (const lotCount of [FEW_LOT_COUNT, MANY_LOT_COUNT]) {
    const { counter, database } = countedDatabase(sqliteDatabase());
    const { group, owner, ports } = await setup(database);
    const lots = numberedLots(lotCount);
    const partQueryCount = await queriesOf(counter, async () =>
      importListPart(ports, owner, group.id, lots, 'list.csv'),
    );
    const finishQueryCount = await queriesOf(counter, async () =>
      finishListImport(ports, owner, group.id, {
        fileId: '',
        listedIdentifiers: [],
        origin: 'list.csv',
        rejectedRowCount: 0,
        states: ['TO'],
        summary: { changed: 0, created: lotCount, delisted: 0, skipped: 0, unchanged: 0 },
      }),
    );
    counts.push([partQueryCount, finishQueryCount]);
  }
  const [few, many] = counts;
  expect(many).toEqual(few);
  expect(few).toEqual([PART_QUERY_COUNT, FINISH_QUERY_COUNT]);
});

test('imports a list in the same number of queries however many lots it has', async () => {
  const few = await importQueryCounts(FEW_LOT_COUNT);
  const many = await importQueryCounts(MANY_LOT_COUNT);
  expect(many).toEqual(few);
});

type FirstListed = ListedPair & Setup;

type GroupRecords = {
  readonly activities: readonly RecordedActivity[];
  readonly lots: readonly ImportedLot[];
};

type ImportedLot = {
  readonly changedFields: readonly (readonly LotField[])[];
  readonly isInLatestList: boolean;
  readonly lot: Lot;
};

type ImportQueryCounts = {
  readonly changedQueryCount: number;
  readonly createdQueryCount: number;
  readonly delistedQueryCount: number;
  readonly unchangedQueryCount: number;
};

type ListedPair = { readonly lot: Lot; readonly other: Lot };

type RecordedActivity = { readonly detail: Activity['detail']; readonly kind: ActivityKind };

type Setup = { readonly group: PurchaseGroup; readonly owner: Person; readonly ports: Ports };
