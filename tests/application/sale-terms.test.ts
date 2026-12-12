import { expect, test } from 'vitest';
import { databasePorts } from '#source/adapters/database/ports';
import { importLots } from '#source/application/list-import';
import { listOpportunities } from '#source/application/opportunities';
import { saveSaleTerms } from '#source/application/sale-terms';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { Acceptance, emptySaleTerms, SaleTermsProblem } from '#source/domain/sale-terms';
import { TaskKind } from '#source/domain/tasks';
import { otherStreetAddress, sampleStreetAddress } from '#tests/support/fake';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const STAGE_PRICE_IN_CENTS = 7_855_678;
const LOWER_STAGE_PRICE_IN_CENTS = 7_000_000;
const DAYS_TO_STAGE = 21;
const FEED_LENGTH = 20;

test('records the sale terms of a lot and shows the next auction stage', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], 'list.csv');
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? '';
  const empty = await showLot(ports, owner, id, null);
  expect(empty.saleTerms).toEqual(emptySaleTerms());
  expect(empty.analysis.upcomingStage).toBeNull();
  expect(empty.analysis.tasks.map((task) => task.kind)).toContain(TaskKind.RECORD_AUCTION_DATES);
  const saved = await saveSaleTerms(ports, owner, id, {
    ...emptySaleTerms(),
    auctioneer: ' Licensed auctioneer ',
    financingAcceptance: Acceptance.REFUSED,
    source: ' Auction notice ',
    stages: [{ minimumPriceInCents: STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-30' }],
  });
  expect(saved).toMatchObject({ auctioneer: 'Licensed auctioneer', source: 'Auction notice' });
  const view = await showLot(ports, owner, id, null);
  expect(view.saleTerms).toEqual(saved);
  expect(view.analysis.upcomingStage).toEqual({
    dayCount: DAYS_TO_STAGE,
    minimumPriceInCents: STAGE_PRICE_IN_CENTS,
    stageNumber: 1,
    startsAt: null,
    startsOn: '2026-12-30',
  });
  expect(view.analysis.tasks.map((task) => task.kind)).not.toContain(TaskKind.RECORD_AUCTION_DATES);
  await expect(saveSaleTerms(ports, owner, id, { ...saved, source: '' })).rejects.toThrow(
    new ValidationError([SaleTermsProblem.ACCEPTANCE_WITHOUT_SOURCE]),
  );
  await saveSaleTerms(ports, owner, id, saved);
  const activities = await ports.activities.recent(group.id, FEED_LENGTH);
  expect(
    activities
      .filter((activity) => activity.kind === ActivityKind.SALE_TERMS_CHANGED)
      .map((activity) => activity.detail),
  ).toEqual([{ parts: 'auctioneer financing-acceptance source stages' }]);
});

test('keeps every version of the sale terms with its source, author, and time', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], 'list.csv');
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? '';
  const first = await saveSaleTerms(ports, owner, id, {
    ...emptySaleTerms(),
    source: 'Auction notice',
    stages: [{ minimumPriceInCents: STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-30' }],
  });
  await saveSaleTerms(ports, owner, id, first);
  await saveSaleTerms(ports, owner, id, {
    ...first,
    source: 'Notice addendum',
    stages: [
      { minimumPriceInCents: LOWER_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-30' },
    ],
  });
  const view = await showLot(ports, owner, id, null);
  expect(
    view.saleTermsHistory.map((version) => ({
      author: version.authorName,
      price: version.terms.stages[0]?.minimumPriceInCents,
      source: version.terms.source,
    })),
  ).toEqual([
    { author: owner.displayName, price: STAGE_PRICE_IN_CENTS, source: 'Auction notice' },
    { author: owner.displayName, price: STAGE_PRICE_IN_CENTS, source: 'Auction notice' },
    { author: owner.displayName, price: LOWER_STAGE_PRICE_IN_CENTS, source: 'Notice addendum' },
  ]);
  const [older, newer] = view.saleTermsHistory.map((version) => Date.parse(version.createdAt));
  expect(older).toBeLessThan(newer ?? 0);
});

test('asks for a fresh check of the sale terms in the week of the auction', async () => {
  const clock = { now: '2026-12-01T12:00:00.000Z' };
  let sequence = 0;
  const ports = databasePorts(
    sqliteDatabase(),
    () => clock.now,
    () => {
      sequence += 1;
      return `id-${String(sequence)}`;
    },
  );
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], 'list.csv');
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const id = opportunity?.id ?? '';
  const terms = await saveSaleTerms(ports, owner, id, {
    ...emptySaleTerms(),
    source: 'Auction notice',
    stages: [{ minimumPriceInCents: STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-12' }],
  });
  const recheckKinds = async (): Promise<TaskKind[]> => {
    const view = await showLot(ports, owner, id, null);
    return view.analysis.tasks
      .filter((task) => task.kind === TaskKind.RECHECK_SALE_TERMS && task.isCritical)
      .map((task) => task.kind);
  };
  await expect(recheckKinds()).resolves.toEqual([]);
  clock.now = '2026-12-09T12:00:00.000Z';
  await expect(recheckKinds()).resolves.toEqual([TaskKind.RECHECK_SALE_TERMS]);
  const [listed] = await listOpportunities(ports, owner, group.id);
  expect(listed?.analysis.tasks.map((task) => task.kind)).toContain(TaskKind.RECHECK_SALE_TERMS);
  await saveSaleTerms(ports, owner, id, terms);
  await expect(recheckKinds()).resolves.toEqual([]);
  const [latest] = await ports.activities.forOpportunity(id);
  expect(latest?.kind).toBe(ActivityKind.SALE_TERMS_CHECKED);
});

test('warns about the other lots auctioned at the same time', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(
    ports,
    owner,
    group.id,
    [
      sampleLot({ address: sampleStreetAddress, sourceIdentifier: 'lot-a' }),
      sampleLot({ address: otherStreetAddress, sourceIdentifier: 'lot-b' }),
      sampleLot({ address: 'Rua C, 3', sourceIdentifier: 'lot-c' }),
    ],
    'list.csv',
  );
  const [first, second, third] = await ports.opportunities.forGroup(group.id);
  if (first == null || second == null || third == null) {
    return;
  }
  const stage = {
    minimumPriceInCents: STAGE_PRICE_IN_CENTS,
    startsAt: '10:00',
    startsOn: '2026-12-30',
  };
  await expect(showLot(ports, owner, first.id, null)).resolves.toMatchObject({ clashingLots: [] });
  await saveSaleTerms(ports, owner, first.id, { ...emptySaleTerms(), stages: [stage] });
  await saveSaleTerms(ports, owner, second.id, { ...emptySaleTerms(), stages: [stage] });
  await saveSaleTerms(ports, owner, third.id, {
    ...emptySaleTerms(),
    stages: [{ ...stage, startsAt: '14:00' }],
  });
  const view = await showLot(ports, owner, first.id, null);
  expect(view.clashingLots).toEqual([{ address: second.lot.address, opportunityId: second.id }]);
});
