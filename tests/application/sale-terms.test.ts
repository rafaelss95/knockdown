import { expect, test } from 'vitest';
import type { LotView } from '#source/application/scenario-editing';
import { lotRecordsOfGroup } from '#source/application/lot-records';
import { saveSaleTerms } from '#source/application/sale-terms';
import { showLot } from '#source/application/scenario-editing';
import { settlingAnalysis } from '#source/application/settling-analysis';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { Acceptance, emptySaleTerms, SaleTermsProblem } from '#source/domain/sale-terms';
import { TaskKind } from '#source/domain/tasks';
import { otherStreetAddress, sampleStreetAddress } from '#tests/support/fake';
import { importedLot, importLots, ownerGroup } from '#tests/support/lot-setup';
import { sampleLot, testPorts } from '#tests/support/ports';
import { recentActivities } from '#tests/support/recent-activities';
import { required } from '#tests/support/required';

const STAGE_PRICE_IN_CENTS = 7_855_678;
const LOWER_STAGE_PRICE_IN_CENTS = 7_000_000;
const DAYS_TO_STAGE = 21;
const FEED_LENGTH = 20;

test('records the sale terms of a lot and shows the next auction stage', async () => {
  const { group, opportunity, owner, ports } = await importedLot();
  const { id } = opportunity;
  const empty = await showLot(ports, owner, id);
  expect(empty.saleTerms).toStrictEqual(emptySaleTerms());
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
  const view = await showLot(ports, owner, id);
  expect(view.saleTerms).toStrictEqual(saved);
  expect(view.analysis.upcomingStage).toStrictEqual({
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
  const activities = await recentActivities(ports, group.id, FEED_LENGTH);
  expect(
    activities
      .filter((activity) => activity.kind === ActivityKind.SALE_TERMS_CHANGED)
      .map((activity) => activity.detail),
  ).toStrictEqual([{ parts: 'auctioneer financing-acceptance source stages' }]);
});

test('keeps every version of the sale terms with its source, author, and time', async () => {
  const { opportunity, owner, ports } = await importedLot();
  const { id } = opportunity;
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
  const view = await showLot(ports, owner, id);
  expect(
    view.saleTermsHistory.map((version) => ({
      author: version.authorName,
      price: version.terms.stages[0]?.minimumPriceInCents,
      source: version.terms.source,
    })),
  ).toStrictEqual([
    { author: owner.displayName, price: STAGE_PRICE_IN_CENTS, source: 'Auction notice' },
    { author: owner.displayName, price: STAGE_PRICE_IN_CENTS, source: 'Auction notice' },
    { author: owner.displayName, price: LOWER_STAGE_PRICE_IN_CENTS, source: 'Notice addendum' },
  ]);
  const [older, newer] = view.saleTermsHistory.map((version) => Date.parse(version.createdAt));
  expect(older).toBeLessThan(required(newer));
});

test('asks for a fresh check of the sale terms in the week of the auction', async () => {
  const clock = { now: '2026-12-01T12:00:00.000Z' };
  const ports = { ...testPorts(), clock: (): string => clock.now };
  const { group, opportunity, owner } = await importedLot(ports);
  const { id } = opportunity;
  const terms = await saveSaleTerms(ports, owner, id, {
    ...emptySaleTerms(),
    source: 'Auction notice',
    stages: [{ minimumPriceInCents: STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-12' }],
  });
  const recheckKinds = async (): Promise<ReadonlyArray<TaskKind>> =>
    criticalRechecks(await showLot(ports, owner, id));
  await expect(recheckKinds()).resolves.toStrictEqual([]);
  clock.now = '2026-12-09T12:00:00.000Z';
  await expect(recheckKinds()).resolves.toStrictEqual([TaskKind.RECHECK_SALE_TERMS]);
  const [first] = await ports.opportunities.forGroup(group.id);
  const stored = required(first);
  const records = await lotRecordsOfGroup(ports, group.id);
  const settled = settlingAnalysis(stored, records.recordsOf(stored));
  expect(settled.tasks.map((task) => task.kind)).toContain(TaskKind.RECHECK_SALE_TERMS);
  await saveSaleTerms(ports, owner, id, terms);
  await expect(recheckKinds()).resolves.toStrictEqual([]);
  const [latest] = await ports.activities.forOpportunity(id);
  expect(latest?.kind).toBe(ActivityKind.SALE_TERMS_CHECKED);
});

test('warns about the other lots auctioned at the same time', async () => {
  const { group, owner, ports } = await ownerGroup();
  await importLots(ports, owner, group.id, {
    lots: [
      sampleLot({ address: sampleStreetAddress, sourceIdentifier: 'lot-a' }),
      sampleLot({ address: otherStreetAddress, sourceIdentifier: 'lot-b' }),
      sampleLot({ address: 'Rua C, 3', sourceIdentifier: 'lot-c' }),
    ],
    origin: 'list.csv',
  });
  const lots = await ports.opportunities.forGroup(group.id);
  const [first = '', second = '', third = ''] = lots.map((opportunity) => opportunity.id);
  const stage = {
    minimumPriceInCents: STAGE_PRICE_IN_CENTS,
    startsAt: '10:00',
    startsOn: '2026-12-30',
  };
  await expect(showLot(ports, owner, first)).resolves.toMatchObject({ clashingLots: [] });
  await saveSaleTerms(ports, owner, first, { ...emptySaleTerms(), stages: [stage] });
  await saveSaleTerms(ports, owner, second, { ...emptySaleTerms(), stages: [stage] });
  await saveSaleTerms(ports, owner, third, {
    ...emptySaleTerms(),
    stages: [{ ...stage, startsAt: '14:00' }],
  });
  const view = await showLot(ports, owner, first);
  expect(view.clashingLots).toStrictEqual([{ address: otherStreetAddress, opportunityId: second }]);
});

function criticalRechecks(view: LotView): ReadonlyArray<TaskKind> {
  return view.analysis.tasks
    .filter((task) => task.kind === TaskKind.RECHECK_SALE_TERMS && task.isCritical)
    .map((task) => task.kind);
}
