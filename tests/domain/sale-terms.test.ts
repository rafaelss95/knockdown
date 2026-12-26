import { expect, test } from 'vitest';
import type { SaleTerms } from '#source/domain/sale-terms';
import {
  Acceptance,
  emptySaleTerms,
  needsFreshCheck,
  nextStage,
  Occupancy,
  SaleTermsPart,
  saleTermsChanges,
  SaleTermsProblem,
  saleTermsProblems,
  upcomingStages,
} from '#source/domain/sale-terms';

const FIRST_STAGE_PRICE_IN_CENTS = 13_093_000;
const SECOND_STAGE_PRICE_IN_CENTS = 7_855_678;
const DAYS_FROM_FIRST_TO_SECOND_STAGE = 15;
const SECOND_STAGE_NUMBER = 2;

function terms(overrides: Partial<SaleTerms> = {}): SaleTerms {
  return {
    ...emptySaleTerms(),
    auctioneer: 'Licensed auctioneer',
    stages: [
      { minimumPriceInCents: FIRST_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-15' },
      { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-30' },
    ],
    ...overrides,
  };
}

test('starts with nothing confirmed and the occupancy not declared', () => {
  expect(emptySaleTerms()).toMatchObject({
    fgtsAcceptance: Acceptance.PENDING,
    financingAcceptance: Acceptance.PENDING,
    occupancy: Occupancy.UNKNOWN,
    stages: [],
  });
});

test('asks for a source before accepting financing and checks the stages', () => {
  expect(saleTermsProblems(terms())).toStrictEqual([]);
  expect(
    saleTermsProblems(
      terms({
        financingAcceptance: Acceptance.ACCEPTED,
        stages: [
          { minimumPriceInCents: -1, startsAt: null, startsOn: '2026-12-30' },
          { minimumPriceInCents: null, startsAt: null, startsOn: '2026-12-15' },
          { minimumPriceInCents: null, startsAt: '10h', startsOn: 'next week' },
        ],
      }),
    ),
  ).toStrictEqual([
    SaleTermsProblem.ACCEPTANCE_WITHOUT_SOURCE,
    SaleTermsProblem.STAGE_DATE,
    SaleTermsProblem.STAGE_ORDER,
    SaleTermsProblem.STAGE_PRICE,
    SaleTermsProblem.STAGE_TIME,
  ]);
  expect(
    saleTermsProblems(terms({ fgtsAcceptance: Acceptance.REFUSED, source: 'Auction notice' })),
  ).toStrictEqual([]);
});

test('a stage without a day asks for the day and not for another order', () => {
  const stage = { minimumPriceInCents: null, startsAt: null, startsOn: '2026-12-15' };
  const stageWithoutDay = { ...stage, startsOn: '' };
  expect(
    [
      [stage, stageWithoutDay],
      [stageWithoutDay, stage],
    ].map((stages) => saleTermsProblems(terms({ stages }))),
  ).toStrictEqual([[SaleTermsProblem.STAGE_DATE], [SaleTermsProblem.STAGE_DATE]]);
});

test('finds the next stage on or after a day', () => {
  expect(nextStage(terms(), '2026-12-09')?.startsOn).toBe('2026-12-15');
  expect(nextStage(terms(), '2026-12-15')?.startsOn).toBe('2026-12-15');
  expect(nextStage(terms(), '2026-12-16')?.startsOn).toBe('2026-12-30');
  expect(nextStage(terms(), '2027-01-01')).toBeNull();
});

test('lists the stages still open with the days left in Brazilian official time', () => {
  const timed = [
    { minimumPriceInCents: FIRST_STAGE_PRICE_IN_CENTS, startsAt: '10:00', startsOn: '2026-12-15' },
    { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-30' },
  ];
  expect(upcomingStages(timed, '2026-12-14T23:30:00.000Z')).toStrictEqual([
    {
      dayCount: 1,
      minimumPriceInCents: FIRST_STAGE_PRICE_IN_CENTS,
      stageNumber: 1,
      startsAt: '10:00',
      startsOn: '2026-12-15',
    },
    {
      dayCount: DAYS_FROM_FIRST_TO_SECOND_STAGE + 1,
      minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS,
      stageNumber: 2,
      startsAt: null,
      startsOn: '2026-12-30',
    },
  ]);
  expect(
    upcomingStages(timed, '2026-12-15T12:59:00.000Z').map((stage) => stage.dayCount),
  ).toStrictEqual([0, DAYS_FROM_FIRST_TO_SECOND_STAGE]);
  expect(
    upcomingStages(timed, '2026-12-15T13:01:00.000Z').map((stage) => stage.stageNumber),
  ).toStrictEqual([SECOND_STAGE_NUMBER]);
  expect(upcomingStages(timed, '2026-12-31T02:59:00.000Z')).toHaveLength(1);
  expect(upcomingStages(timed, '2026-12-31T03:00:00.000Z')).toStrictEqual([]);
});

test('names the parts of the terms that changed', () => {
  expect(saleTermsChanges(terms(), terms())).toStrictEqual([]);
  expect(
    saleTermsChanges(
      terms(),
      terms({ financingAcceptance: Acceptance.REFUSED, paymentRules: 'Cash', stages: [] }),
    ),
  ).toStrictEqual([
    SaleTermsPart.FINANCING_ACCEPTANCE,
    SaleTermsPart.PAYMENT_RULES,
    SaleTermsPart.STAGES,
  ]);
  expect(
    saleTermsChanges(emptySaleTerms(), {
      ...emptySaleTerms(),
      auctioneer: 'A',
      commissionRule: 'B',
      declaredDebts: 'C',
      fgtsAcceptance: Acceptance.ACCEPTED,
      occupancy: Occupancy.VACANT,
      source: 'D',
    }),
  ).toStrictEqual([
    SaleTermsPart.AUCTIONEER,
    SaleTermsPart.COMMISSION_RULE,
    SaleTermsPart.DECLARED_DEBTS,
    SaleTermsPart.FGTS_ACCEPTANCE,
    SaleTermsPart.OCCUPANCY,
    SaleTermsPart.SOURCE,
  ]);
});

test('asks for a fresh check only in the week of the next stage and only once', () => {
  const upcoming = terms({
    stages: [{ minimumPriceInCents: null, startsAt: null, startsOn: '2026-12-12' }],
  });
  expect(needsFreshCheck(upcoming, '2026-12-01', '2026-12-04')).toBe(false);
  expect(needsFreshCheck(upcoming, '2026-12-01', '2026-12-05')).toBe(true);
  expect(needsFreshCheck(upcoming, '2026-12-05', '2026-12-09')).toBe(false);
  expect(needsFreshCheck(upcoming, '2026-12-01', '2026-12-13')).toBe(false);
  expect(needsFreshCheck(emptySaleTerms(), '2026-12-01', '2026-12-09')).toBe(false);
});
