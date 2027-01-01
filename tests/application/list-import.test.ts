import { expect, test } from 'vitest';
import type { ImportSummary } from '#source/application/list-import';
import type { Ports } from '#source/application/ports';
import type { Activity } from '#source/application/stored-records';
import type { Lot } from '#source/domain/lot';
import type { OwnerGroup } from '#tests/support/lot-setup';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { finishListImport, importListPart } from '#source/application/list-import';
import { openSearch, saveSearch, signIn } from '#source/application/people';
import { ActivityKind } from '#source/domain/activity';
import { LotField } from '#source/domain/lot';
import { countedDatabase, queriesOf } from '#tests/support/counted-database';
import { COAST_CITY, SAMPLE_CITY } from '#tests/support/fake';
import { importLots, ownerGroup } from '#tests/support/lot-setup';
import { numberedLots, sampleLot, testPorts } from '#tests/support/ports';
import { recentActivities } from '#tests/support/recent-activities';
import { required } from '#tests/support/required';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const NEW_PRICE_IN_CENTS = 7_000_000;
const RECENT_ACTIVITY_COUNT = 20;
const FEW_LOT_COUNT = 2;
const MANY_LOT_COUNT = 7;
const LONG_DESCRIPTION_LENGTH = 400_000;
const LONG_LOT_COUNT = 3;
const REJECTED_ROW_COUNT = 2;
const PART_LOT_COUNT = 2;
const PART_QUERY_COUNT = 5;
const FINISH_QUERY_COUNT = 3;

function refuseGroupRead(): Promise<never> {
  return Promise.reject(new TypeError('A part read the whole group.'));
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
  { group, owner, ports }: OwnerGroup,
  lots: ReadonlyArray<Lot>,
  origin: string,
): Promise<ImportSummary> {
  let summary: ImportSummary = { changed: 0, created: 0, delisted: 0, skipped: 0, unchanged: 0 };
  for (let start = 0; start < lots.length; start += PART_LOT_COUNT) {
    const partLots = lots.slice(start, start + PART_LOT_COUNT);
    summary = addedSummaries(
      summary,
      await importListPart(ports, owner, group.id, { lots: partLots, origin }),
    );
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

async function groupRecords({ group, ports }: OwnerGroup): Promise<GroupRecords> {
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
  const activities = await recentActivities(ports, group.id, RECENT_ACTIVITY_COUNT);
  return {
    activities: activities.map((activity) => ({ detail: activity.detail, kind: activity.kind })),
    lots: lots.toSorted((one, other) =>
      one.lot.sourceIdentifier.localeCompare(other.lot.sourceIdentifier),
    ),
  };
}

async function importQueryCounts(lotCount: number): Promise<ImportQueryCounts> {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const { group, owner, ports } = await ownerGroup(testPorts(database));
  const lots = numberedLots(lotCount);
  const changedLots = lots.map((lot) => ({ ...lot, priceInCents: NEW_PRICE_IN_CENTS }));
  const createdQueryCount = await queriesOf(counter, () =>
    importLots(ports, owner, group.id, { lots, origin: 'first.csv' }),
  );
  const unchangedQueryCount = await queriesOf(counter, () =>
    importLots(ports, owner, group.id, { lots, origin: 'second.csv' }),
  );
  const changedQueryCount = await queriesOf(counter, () =>
    importLots(ports, owner, group.id, { lots: changedLots, origin: 'third.csv' }),
  );
  const delistedQueryCount = await queriesOf(counter, () =>
    importLots(ports, owner, group.id, {
      lots: [sampleLot({ sourceIdentifier: 'other' })],
      origin: 'fourth.csv',
    }),
  );
  return { changedQueryCount, createdQueryCount, delistedQueryCount, unchangedQueryCount };
}

async function firstListed(): Promise<FirstListed> {
  const { group, owner, ports } = await ownerGroup();
  const lot = sampleLot();
  await importLots(ports, owner, group.id, { lots: [lot], origin: 'first.csv' });
  return { group, lot, other: sampleLot({ sourceIdentifier: '2000000000002' }), owner, ports };
}

test('imports a list, skips lots outside the search, and records changes as versions', async () => {
  const { group, owner, ports } = await ownerGroup();
  await saveSearch(ports, owner, group.id, { ...openSearch(), cities: [SAMPLE_CITY] });
  const inside = sampleLot();
  const outside = sampleLot({ city: COAST_CITY, sourceIdentifier: '2000000000001' });
  const first = await importLots(ports, owner, group.id, {
    lots: [inside, outside],
    origin: 'list-to.csv',
  });
  const repeated = await importLots(ports, owner, group.id, {
    lots: [inside, outside],
    origin: 'list-to.csv',
  });
  const changed = await importLots(ports, owner, group.id, {
    lots: [{ ...inside, priceInCents: NEW_PRICE_IN_CENTS }],
    origin: 'list-to-2.csv',
  });
  expect({ changed, first, repeated }).toStrictEqual({
    changed: { changed: 1, created: 0, delisted: 0, skipped: 0, unchanged: 0 },
    first: { changed: 0, created: 1, delisted: 0, skipped: 1, unchanged: 0 },
    repeated: { changed: 0, created: 0, delisted: 0, skipped: 1, unchanged: 1 },
  });
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  expect(opportunity?.lot.priceInCents).toBe(NEW_PRICE_IN_CENTS);
  const versions = await ports.opportunities.versions(required(opportunity?.id));
  expect(versions.map((version) => version.changedFields)).toStrictEqual([[], [LotField.PRICE]]);
  const activities = await recentActivities(ports, group.id, RECENT_ACTIVITY_COUNT);
  const kinds = activities.map((activity) => activity.kind);
  expect(kinds).toContain(ActivityKind.LOT_CHANGED);
  expect(kinds).toContain(ActivityKind.LIST_IMPORTED);
});

test('marks a lot missing from a later list of the same state and restores it when it returns', async () => {
  const { group, lot, other, owner, ports } = await firstListed();
  const later = await importLots(ports, owner, group.id, { lots: [other], origin: 'second.csv' });
  expect(later.delisted).toBe(1);
  await expect(
    ports.opportunities.forSourceIdentifiers(group.id, [lot.sourceIdentifier]),
  ).resolves.toMatchObject([{ isInLatestList: false }]);
  await importLots(ports, owner, group.id, { lots: [lot, other], origin: 'third.csv' });
  await expect(
    ports.opportunities.forSourceIdentifiers(group.id, [lot.sourceIdentifier]),
  ).resolves.toMatchObject([{ isInLatestList: true }]);
});

test('logs the file, the states, and the rows the import could not read', async () => {
  const { group, owner, ports } = await ownerGroup();
  await importLots(ports, owner, group.id, {
    lots: [sampleLot({ sourceIdentifier: 'rio', state: 'RJ' }), sampleLot()],
    origin: 'lists.csv',
    rejectedRowCount: REJECTED_ROW_COUNT,
  });
  const [latest] = await recentActivities(ports, group.id, 1);
  expect(latest).toMatchObject({
    detail: { origin: 'lists.csv', rejected: REJECTED_ROW_COUNT, states: 'RJ TO' },
    kind: ActivityKind.LIST_IMPORTED,
  });
});

test('keeps one opportunity for a lot listed twice in the same file', async () => {
  const { group, owner, ports } = await ownerGroup();
  const lot = sampleLot();
  const summary = await importLots(ports, owner, group.id, {
    lots: [lot, { ...lot, priceInCents: NEW_PRICE_IN_CENTS }],
    origin: 'list.csv',
  });
  expect(summary).toStrictEqual({ changed: 1, created: 1, delisted: 0, skipped: 0, unchanged: 0 });
  const opportunities = await ports.opportunities.forGroup(group.id);
  expect(opportunities.map((opportunity) => opportunity.lot.priceInCents)).toStrictEqual([
    NEW_PRICE_IN_CENTS,
  ]);
  const [onlyLot] = opportunities;
  const versions = await ports.opportunities.versions(required(onlyLot?.id));
  expect(versions.map((version) => version.changedFields)).toStrictEqual([[], [LotField.PRICE]]);
});

test('writes nothing when an import fails partway', async () => {
  const database = sqliteDatabase();
  const failure = { insert: 'INSERT INTO activities' };
  const { group, owner, ports } = await ownerGroup(
    testPorts({
      batch: (statements) => database.batch(statements),
      prepare: (query) => database.prepare(query.replace('INSERT INTO activities', failure.insert)),
    }),
  );
  failure.insert = 'INSERT INTO absent_table';
  await expect(
    importLots(ports, owner, group.id, { lots: numberedLots(FEW_LOT_COUNT), origin: 'list.csv' }),
  ).rejects.toMatchObject({ message: 'no such table: absent_table' });
  failure.insert = 'INSERT INTO activities';
  await expect(ports.opportunities.forGroup(group.id)).resolves.toStrictEqual([]);
  await expect(recentActivities(ports, group.id, RECENT_ACTIVITY_COUNT)).resolves.toStrictEqual([]);
});

test('imports lots whose rows do not fit in one statement', async () => {
  const { group, owner, ports } = await ownerGroup();
  const lots = numberedLots(LONG_LOT_COUNT, { description: 'a'.repeat(LONG_DESCRIPTION_LENGTH) });
  await importLots(ports, owner, group.id, { lots, origin: 'list.csv' });
  const opportunities = await ports.opportunities.forGroup(group.id);
  expect(opportunities.map((opportunity) => opportunity.lot)).toStrictEqual(lots);
  for (const opportunity of opportunities) {
    const versions = await ports.opportunities.versions(opportunity.id);
    expect(versions.map((version) => version.lot)).toStrictEqual([opportunity.lot]);
  }
});

test('imports a list in parts with the same result as one import', async () => {
  const whole = await ownerGroup();
  const parted = await ownerGroup();
  for (const { group, owner, ports } of [whole, parted]) {
    await saveSearch(ports, owner, group.id, { ...openSearch(), cities: [SAMPLE_CITY] });
  }
  const repriced = sampleLot({ sourceIdentifier: '2000000000001' });
  const kept = sampleLot({ sourceIdentifier: '2000000000002' });
  const dropped = sampleLot({ sourceIdentifier: '2000000000003' });
  const outside = sampleLot({ city: COAST_CITY, sourceIdentifier: '2000000000004' });
  const otherState = sampleLot({ sourceIdentifier: '2000000000005', state: 'PI' });
  const added = sampleLot({ sourceIdentifier: '2000000000006' });
  const firstList = [repriced, kept, dropped, outside, otherState];
  const secondList = [{ ...repriced, priceInCents: NEW_PRICE_IN_CENTS }, kept, outside, added];
  const wholeSummaries: ImportSummary[] = [];
  const partedSummaries: ImportSummary[] = [];
  for (const list of [firstList, secondList, secondList]) {
    wholeSummaries.push(
      await importLots(whole.ports, whole.owner, whole.group.id, {
        lots: list,
        origin: 'list.csv',
        rejectedRowCount: REJECTED_ROW_COUNT,
      }),
    );
    partedSummaries.push(await importInParts(parted, list, 'list.csv'));
  }
  expect(partedSummaries).toStrictEqual(wholeSummaries);
  expect(wholeSummaries.slice(1)).toStrictEqual([
    { changed: 1, created: 1, delisted: 1, skipped: 1, unchanged: 1 },
    { changed: 0, created: 0, delisted: 0, skipped: 1, unchanged: 3 },
  ]);
  await expect(groupRecords(parted)).resolves.toStrictEqual(await groupRecords(whole));
});

test('leaves the list flags and the list activity to the end of an import in parts', async () => {
  const { group, lot, other, owner, ports } = await firstListed();
  const summary = await importListPart(ports, owner, group.id, {
    lots: [other],
    origin: 'second.csv',
  });
  expect(summary).toStrictEqual({ changed: 0, created: 1, delisted: 0, skipped: 0, unchanged: 0 });
  await expect(
    ports.opportunities.forSourceIdentifiers(group.id, [lot.sourceIdentifier]),
  ).resolves.toMatchObject([{ isInLatestList: true }]);
  const [latest] = await recentActivities(ports, group.id, 1);
  expect(latest?.kind).toBe(ActivityKind.LOT_CREATED);
});

test('reads only the lots of a part, never the whole group', async () => {
  const { group, owner, ports } = await ownerGroup();
  await importLots(ports, owner, group.id, {
    lots: numberedLots(MANY_LOT_COUNT),
    origin: 'first.csv',
  });
  const guarded: Ports = {
    ...ports,
    lotFields: { ...ports.lotFields, forGroup: refuseGroupRead },
    opportunities: {
      ...ports.opportunities,
      forGroup: refuseGroupRead,
      versionsOfRecordedLots: refuseGroupRead,
    },
  };
  const changed = numberedLots(FEW_LOT_COUNT, { priceInCents: NEW_PRICE_IN_CENTS });
  await expect(
    importListPart(guarded, owner, group.id, { lots: changed, origin: 'second.csv' }),
  ).resolves.toStrictEqual({
    changed: FEW_LOT_COUNT,
    created: 0,
    delisted: 0,
    skipped: 0,
    unchanged: 0,
  });
});

test('refuses a part or the end of an import from a person outside the group', async () => {
  const { group, ports } = await ownerGroup();
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(
    importListPart(ports, stranger, group.id, { lots: [sampleLot()], origin: 'list.csv' }),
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
    const { group, owner, ports } = await ownerGroup(testPorts(database));
    const lots = numberedLots(lotCount);
    const partQueryCount = await queriesOf(counter, () =>
      importListPart(ports, owner, group.id, { lots, origin: 'list.csv' }),
    );
    const finishQueryCount = await queriesOf(counter, () =>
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
  expect(many).toStrictEqual(few);
  expect(few).toStrictEqual([PART_QUERY_COUNT, FINISH_QUERY_COUNT]);
});

test('imports a list in the same number of queries however many lots it has', async () => {
  const few = await importQueryCounts(FEW_LOT_COUNT);
  const many = await importQueryCounts(MANY_LOT_COUNT);
  expect(many).toStrictEqual(few);
});

type FirstListed = ListedPair & OwnerGroup;

type GroupRecords = {
  activities: ReadonlyArray<RecordedActivity>;
  lots: ReadonlyArray<ImportedLot>;
};

type ImportQueryCounts = {
  changedQueryCount: number;
  createdQueryCount: number;
  delistedQueryCount: number;
  unchangedQueryCount: number;
};

type ImportedLot = {
  changedFields: ReadonlyArray<ReadonlyArray<LotField>>;
  isInLatestList: boolean;
  lot: Lot;
};

type ListedPair = { lot: Lot; other: Lot };

type RecordedActivity = { detail: Activity['detail']; kind: ActivityKind };
