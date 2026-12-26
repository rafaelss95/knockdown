import { expect, test } from 'vitest';
import { CostLineKind } from '#source/domain/cost-line';
import { monthsSensitivity, salePriceSensitivity } from '#source/domain/sensitivity';
import {
  aggregateLine,
  costLine,
  REFERENCE_BID_IN_CENTS,
  referenceScenario,
} from '#tests/support/reference-example';

const MONTHLY_COST_IN_CENTS = 100_000;

test('shows the reference result at four sale prices', () => {
  expect(salePriceSensitivity(referenceScenario(), REFERENCE_BID_IN_CENTS)).toStrictEqual([
    {
      monthsToSale: 12,
      profitInCents: -413_089,
      returnOnTotalCostInBasisPoints: -368,
      salePriceInCents: 10_800_000,
      shareOfSalePriceInBasisPoints: 8000,
    },
    {
      monthsToSale: 12,
      profitInCents: 936_911,
      returnOnTotalCostInBasisPoints: 836,
      salePriceInCents: 12_150_000,
      shareOfSalePriceInBasisPoints: 9000,
    },
    {
      monthsToSale: 12,
      profitInCents: 2_286_911,
      returnOnTotalCostInBasisPoints: 2040,
      salePriceInCents: 13_500_000,
      shareOfSalePriceInBasisPoints: 10_000,
    },
    {
      monthsToSale: 12,
      profitInCents: 3_636_911,
      returnOnTotalCostInBasisPoints: 3243,
      salePriceInCents: 14_850_000,
      shareOfSalePriceInBasisPoints: 11_000,
    },
  ]);
});

test('shows months only when a line is monthly', () => {
  const scenario = referenceScenario({
    costLines: [
      aggregateLine(),
      costLine({ amountInCents: MONTHLY_COST_IN_CENTS, kind: CostLineKind.MONTHLY }),
    ],
  });
  expect(monthsSensitivity(scenario, REFERENCE_BID_IN_CENTS)).toMatchObject([
    { monthsToSale: 6, profitInCents: 1_686_911 },
    { monthsToSale: 12, profitInCents: 1_086_911 },
    { monthsToSale: 18, profitInCents: 486_911 },
  ]);
  expect(monthsSensitivity(referenceScenario(), REFERENCE_BID_IN_CENTS)).toStrictEqual([]);
});

test('shows nothing when the scenario is incomplete', () => {
  expect(
    salePriceSensitivity(referenceScenario({ salePriceInCents: null }), REFERENCE_BID_IN_CENTS),
  ).toStrictEqual([]);
  const missingMonths = referenceScenario({
    costLines: [costLine({ amountInCents: MONTHLY_COST_IN_CENTS, kind: CostLineKind.MONTHLY })],
    salePriceInCents: null,
  });
  expect(monthsSensitivity(missingMonths, REFERENCE_BID_IN_CENTS)).toStrictEqual([]);
});
