import { expect, test } from 'vitest';
import { bidLimit, breakEvenPoints, returnCeiling } from '#source/domain/ceiling';
import { CostLineKind } from '#source/domain/cost-line';
import {
  aggregateLine,
  costLine,
  REFERENCE_BID_IN_CENTS,
  referenceScenario,
} from '#tests/support/reference-example';

const TARGET_PROFIT_IN_CENTS = 1_000_000;
const UNREACHABLE_TARGET_IN_CENTS = 20_000_000;
const COMMISSION_IN_BASIS_POINTS = 500;
const LOSING_BID_IN_CENTS = 11_000_000;

test('finds the return ceiling and the bid limit of the reference example', () => {
  expect({
    limit: bidLimit(referenceScenario()),
    target: returnCeiling(referenceScenario({ targetProfitInCents: TARGET_PROFIT_IN_CENTS })),
    zero: returnCeiling(referenceScenario()),
  }).toStrictEqual({ limit: 10_142_589, target: 9_142_589, zero: 10_142_589 });
});

test('shows the break-even points of the reference example', () => {
  expect(breakEvenPoints(referenceScenario(), REFERENCE_BID_IN_CENTS)).toStrictEqual({
    bidLimitInCents: 10_142_589,
    costRiseInBasisPoints: 6812,
    saleDropInBasisPoints: 1694,
  });
});

test('keeps the commission inside the ceiling to the cent', () => {
  const scenario = referenceScenario({
    costLines: [
      aggregateLine(),
      costLine({
        kind: CostLineKind.PERCENTAGE_OF_BID,
        rateInBasisPoints: COMMISSION_IN_BASIS_POINTS,
      }),
    ],
  });
  expect({ ceiling: returnCeiling(scenario) }).toStrictEqual({ ceiling: 9_659_609 });
});

test('returns no ceiling when the inputs are missing or the target cannot be reached', () => {
  expect(returnCeiling(referenceScenario({ salePriceInCents: null }))).toBeNull();
  expect(
    returnCeiling(referenceScenario({ targetProfitInCents: UNREACHABLE_TARGET_IN_CENTS })),
  ).toBeNull();
  expect(
    breakEvenPoints(referenceScenario({ salePriceInCents: null }), REFERENCE_BID_IN_CENTS),
  ).toBeNull();
});

test('returns no sale drop or cost rise for a bid that already loses money', () => {
  expect(breakEvenPoints(referenceScenario(), LOSING_BID_IN_CENTS)).toStrictEqual({
    bidLimitInCents: 10_142_589,
    costRiseInBasisPoints: null,
    saleDropInBasisPoints: null,
  });
});
