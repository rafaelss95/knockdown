import { expect, test } from 'vitest';
import { CostGroup, CostLineKind, CostTiming } from '#source/domain/cost-line';
import { EvidenceClass } from '#source/domain/evidence';
import { evaluateScenario, missingInputs, ScenarioInput } from '#source/domain/scenario';
import {
  aggregateLine,
  costLine,
  REFERENCE_AGGREGATE_COST_IN_CENTS,
  REFERENCE_BID_IN_CENTS,
  referenceScenario,
} from '#tests/support/reference-example';
import { required } from '#tests/support/required';

const FIXED_COST_IN_CENTS = 1_000_000;
const INCOME_TAX_IN_BASIS_POINTS = 1500;
const BROKERAGE_IN_BASIS_POINTS = 600;
const MONTHLY_COST_IN_CENTS = 100_000;
const INCOME_TAX_IN_CENTS = 575_148;
const BROKERAGE_IN_CENTS = 810_000;
const ITEMIZED_IN_CENTS = 100_000;
const AGGREGATE_LEFT_IN_CENTS = 3_257_411;
const OVERSIZED_ITEMIZED_IN_CENTS = 4_000_000;
const CARRYING_TAX_IN_CENTS = 150_000;

test('reproduces the reference example to the cent', () => {
  expect(evaluateScenario(referenceScenario(), REFERENCE_BID_IN_CENTS)).toStrictEqual({
    missingInputs: [],
    result: {
      bidInCents: 7_855_678,
      cashBeforeSaleInCents: 11_213_089,
      costBeforeTaxInCents: 3_357_411,
      incomeTaxInCents: 0,
      itemizedInCents: 0,
      lineAmountsInCents: [REFERENCE_AGGREGATE_COST_IN_CENTS],
      profitBeforeTaxInCents: 2_286_911,
      profitInCents: 2_286_911,
      returnOnBidInBasisPoints: 2911,
      returnOnTotalCostInBasisPoints: 2040,
      salePriceInCents: 13_500_000,
      totalCostInCents: 11_213_089,
    },
  });
});

test('taxes the gain and keeps costs paid at the sale out of the cash', () => {
  const scenario = referenceScenario({
    costLines: [
      costLine({ amountInCents: FIXED_COST_IN_CENTS }),
      costLine({
        kind: CostLineKind.INCOME_TAX,
        rateInBasisPoints: INCOME_TAX_IN_BASIS_POINTS,
        timing: CostTiming.AT_SALE,
      }),
      costLine({
        kind: CostLineKind.PERCENTAGE_OF_SALE,
        rateInBasisPoints: BROKERAGE_IN_BASIS_POINTS,
        timing: CostTiming.AT_SALE,
      }),
    ],
  });
  expect(evaluateScenario(scenario, REFERENCE_BID_IN_CENTS).result).toMatchObject({
    cashBeforeSaleInCents: 8_855_678,
    costBeforeTaxInCents: 1_810_000,
    incomeTaxInCents: 575_148,
    lineAmountsInCents: [FIXED_COST_IN_CENTS, INCOME_TAX_IN_CENTS, BROKERAGE_IN_CENTS],
    profitBeforeTaxInCents: 3_834_322,
    profitInCents: 3_259_174,
    totalCostInCents: 10_240_826,
  });
});

test('taxes the gain without deducting the carrying costs', () => {
  const deducted = required(taxed(CostGroup.RENOVATION));
  expect(taxed(CostGroup.CARRYING)).toBe(deducted + CARRYING_TAX_IN_CENTS);
});

test('names every missing input instead of using zero', () => {
  const aggregate = aggregateLine();
  const scenario = referenceScenario({
    costLines: [
      aggregate,
      costLine({ amountInCents: MONTHLY_COST_IN_CENTS, kind: CostLineKind.MONTHLY }),
      costLine({
        evidence: { evidenceClass: EvidenceClass.MISSING, source: '' },
        label: 'Renovation',
      }),
    ],
    monthsToSale: null,
    salePriceInCents: null,
  });
  expect(missingInputs(scenario)).toStrictEqual([
    { input: ScenarioInput.SALE_PRICE, label: '' },
    { input: ScenarioInput.MONTHS_TO_SALE, label: '' },
    { input: ScenarioInput.COST_LINE, label: 'Renovation' },
  ]);
  expect(evaluateScenario(scenario, REFERENCE_BID_IN_CENTS).result).toBeNull();
});

test('does not compute a return on a bid of zero', () => {
  expect(evaluateScenario(referenceScenario(), 0).result).toMatchObject({
    returnOnBidInBasisPoints: null,
    returnOnTotalCostInBasisPoints: 30_210,
  });
});

test('lowers the amount left to itemize by each itemized line and keeps the total', () => {
  const itemized = costLine({
    amountInCents: ITEMIZED_IN_CENTS,
    isItemized: true,
    label: 'Deed and registry',
  });
  const aggregate = aggregateLine();
  expect(
    evaluateScenario(
      referenceScenario({ costLines: [aggregate, itemized] }),
      REFERENCE_BID_IN_CENTS,
    ).result,
  ).toMatchObject({
    itemizedInCents: ITEMIZED_IN_CENTS,
    lineAmountsInCents: [AGGREGATE_LEFT_IN_CENTS, ITEMIZED_IN_CENTS],
    profitInCents: 2_286_911,
    totalCostInCents: 11_213_089,
  });
  expect(
    evaluateScenario(
      referenceScenario({
        costLines: [aggregate, { ...itemized, amountInCents: OVERSIZED_ITEMIZED_IN_CENTS }],
      }),
      REFERENCE_BID_IN_CENTS,
    ).result,
  ).toMatchObject({
    lineAmountsInCents: [0, OVERSIZED_ITEMIZED_IN_CENTS],
    totalCostInCents: 11_855_678,
  });
});

function taxed(group: CostGroup): number | null {
  const scenario = referenceScenario({
    costLines: [
      costLine({ amountInCents: FIXED_COST_IN_CENTS, group }),
      costLine({
        kind: CostLineKind.INCOME_TAX,
        rateInBasisPoints: INCOME_TAX_IN_BASIS_POINTS,
        timing: CostTiming.AT_SALE,
      }),
    ],
  });
  return required(evaluateScenario(scenario, REFERENCE_BID_IN_CENTS).result?.incomeTaxInCents);
}
