import { expect, test } from 'vitest';
import {
  canItemize,
  CostLineKind,
  incomeTaxAmount,
  isRateKind,
  lineAmountBeforeTax,
  lineParameter,
} from '#source/domain/cost-line';
import { EvidenceClass } from '#source/domain/evidence';
import {
  costLine,
  REFERENCE_BID_IN_CENTS,
  REFERENCE_MONTHS_TO_SALE,
  REFERENCE_SALE_PRICE_IN_CENTS,
} from '#tests/support/reference-example';

const FIXED_COST_IN_CENTS = 100_000;
const MONTHLY_COST_IN_CENTS = 50_000;
const COMMISSION_IN_BASIS_POINTS = 500;
const BROKERAGE_IN_BASIS_POINTS = 600;
const INCOME_TAX_IN_BASIS_POINTS = 1500;
const PROFIT_BEFORE_TAX_IN_CENTS = 1_000_000;
const context = {
  bidInCents: REFERENCE_BID_IN_CENTS,
  monthsToSale: REFERENCE_MONTHS_TO_SALE,
  salePriceInCents: REFERENCE_SALE_PRICE_IN_CENTS,
};

test('knows which kinds hold a rate', () => {
  expect(Object.values(CostLineKind).filter((kind) => isRateKind(kind))).toStrictEqual([
    CostLineKind.INCOME_TAX,
    CostLineKind.PERCENTAGE_OF_BID,
    CostLineKind.PERCENTAGE_OF_SALE,
  ]);
});

test('lets every line but the aggregate and the income tax itemize the aggregate', () => {
  expect(Object.values(CostLineKind).filter((kind) => canItemize(kind))).toStrictEqual([
    CostLineKind.FIXED,
    CostLineKind.MONTHLY,
    CostLineKind.PERCENTAGE_OF_BID,
    CostLineKind.PERCENTAGE_OF_SALE,
  ]);
});

test('computes the amount of each kind of line before tax', () => {
  expect({
    aggregate: amount(CostLineKind.AGGREGATE, FIXED_COST_IN_CENTS, null),
    fixed: amount(CostLineKind.FIXED, FIXED_COST_IN_CENTS, null),
    incomeTax: amount(CostLineKind.INCOME_TAX, null, INCOME_TAX_IN_BASIS_POINTS),
    monthly: amount(CostLineKind.MONTHLY, MONTHLY_COST_IN_CENTS, null),
    percentageOfBid: amount(CostLineKind.PERCENTAGE_OF_BID, null, COMMISSION_IN_BASIS_POINTS),
    percentageOfSale: amount(CostLineKind.PERCENTAGE_OF_SALE, null, BROKERAGE_IN_BASIS_POINTS),
  }).toStrictEqual({
    aggregate: 100_000,
    fixed: 100_000,
    incomeTax: 0,
    monthly: 600_000,
    percentageOfBid: 392_784,
    percentageOfSale: 810_000,
  });
});

test('reads the parameter of a line unless its evidence is missing', () => {
  const missing = costLine({
    amountInCents: FIXED_COST_IN_CENTS,
    evidence: { evidenceClass: EvidenceClass.MISSING, source: '' },
  });
  expect(lineParameter(missing)).toBeNull();
  expect(lineAmountBeforeTax(missing, context)).toBe(0);
  expect(lineParameter(costLine({ amountInCents: FIXED_COST_IN_CENTS }))).toBe(FIXED_COST_IN_CENTS);
});

test('taxes only a positive profit and only on an income tax line', () => {
  const tax = costLine({
    kind: CostLineKind.INCOME_TAX,
    rateInBasisPoints: INCOME_TAX_IN_BASIS_POINTS,
  });
  expect({
    fixed: incomeTaxAmount(
      costLine({ amountInCents: FIXED_COST_IN_CENTS }),
      PROFIT_BEFORE_TAX_IN_CENTS,
    ),
    loss: incomeTaxAmount(tax, -PROFIT_BEFORE_TAX_IN_CENTS),
    profit: incomeTaxAmount(tax, PROFIT_BEFORE_TAX_IN_CENTS),
  }).toStrictEqual({ fixed: 0, loss: 0, profit: 150_000 });
});

function amount(kind: CostLineKind, amountInCents: number | null, rate: number | null): number {
  return lineAmountBeforeTax(costLine({ amountInCents, kind, rateInBasisPoints: rate }), context);
}
