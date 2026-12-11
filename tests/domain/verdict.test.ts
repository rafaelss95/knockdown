import { expect, test } from 'vitest';
import { ScenarioInput } from '#source/domain/scenario';
import { judgeLot, Verdict, verdictRank } from '#source/domain/verdict';
import {
  aggregateLine,
  REFERENCE_BID_IN_CENTS,
  referenceScenario,
} from '#tests/support/reference-example';

const TWENTY_PERCENT_IN_BASIS_POINTS = 2000;
const TWENTY_FIVE_PERCENT_IN_BASIS_POINTS = 2500;
const LOSING_BID_IN_CENTS = 11_000_000;
const SALE_PRICE_IN_CENTS = 100;

test('calls the reference example worthwhile at a target of 20%', () => {
  expect(
    judgeLot(referenceScenario(), REFERENCE_BID_IN_CENTS, TWENTY_PERCENT_IN_BASIS_POINTS),
  ).toEqual({
    bidInCents: REFERENCE_BID_IN_CENTS,
    isPessimisticLoss: false,
    maximumBidInCents: 7_893_057,
    missingInputs: [],
    pessimisticProfitInCents: 936_911,
    returnOnTotalCostInBasisPoints: 2040,
    targetReturnInBasisPoints: TWENTY_PERCENT_IN_BASIS_POINTS,
    verdict: Verdict.WORTHWHILE,
  });
});

test('calls the reference example below the target at 25%', () => {
  const judgment = judgeLot(
    referenceScenario(),
    REFERENCE_BID_IN_CENTS,
    TWENTY_FIVE_PERCENT_IN_BASIS_POINTS,
  );
  expect({ maximum: judgment.maximumBidInCents, verdict: judgment.verdict }).toEqual({
    maximum: 7_443_021,
    verdict: Verdict.BELOW_TARGET,
  });
});

test('calls a lot that loses money at its price a loss, even without a target', () => {
  expect(judgeLot(referenceScenario(), LOSING_BID_IN_CENTS, null)).toMatchObject({
    maximumBidInCents: null,
    verdict: Verdict.LOSS,
  });
});

test('leaves the verdict incomplete without a target, a price, or a scenario input', () => {
  expect(judgeLot(referenceScenario(), REFERENCE_BID_IN_CENTS, null).verdict).toBe(
    Verdict.INCOMPLETE,
  );
  expect(judgeLot(referenceScenario(), null, TWENTY_PERCENT_IN_BASIS_POINTS)).toMatchObject({
    missingInputs: [],
    verdict: Verdict.INCOMPLETE,
  });
  expect(
    judgeLot(
      referenceScenario({ salePriceInCents: null }),
      REFERENCE_BID_IN_CENTS,
      TWENTY_PERCENT_IN_BASIS_POINTS,
    ),
  ).toMatchObject({
    missingInputs: [{ input: ScenarioInput.SALE_PRICE, label: '' }],
    verdict: Verdict.INCOMPLETE,
  });
});

test('leaves the verdict incomplete when the total cost is zero', () => {
  const scenario = referenceScenario({
    costLines: [aggregateLine(0)],
    salePriceInCents: SALE_PRICE_IN_CENTS,
  });
  expect(judgeLot(scenario, 0, TWENTY_PERCENT_IN_BASIS_POINTS)).toMatchObject({
    maximumBidInCents: null,
    verdict: Verdict.INCOMPLETE,
  });
});

test('orders worthwhile lots first and losses last', () => {
  expect(
    [Verdict.LOSS, Verdict.INCOMPLETE, Verdict.WORTHWHILE, Verdict.BELOW_TARGET].toSorted(
      (one, other) => verdictRank(one) - verdictRank(other),
    ),
  ).toEqual([Verdict.WORTHWHILE, Verdict.BELOW_TARGET, Verdict.INCOMPLETE, Verdict.LOSS]);
});
