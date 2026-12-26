import { expect, test } from 'vitest';
import type { Scenario } from '#source/domain/scenario';
import { largestSatisfying } from '#source/domain/bisection';
import { CostLineKind } from '#source/domain/cost-line';
import { evaluateScenario, ScenarioInput } from '#source/domain/scenario';
import { judgeLot, Verdict, verdictRank } from '#source/domain/verdict';
import {
  aggregateLine,
  costLine,
  REFERENCE_BID_IN_CENTS,
  REFERENCE_MONTHS_TO_SALE,
  REFERENCE_SALE_PRICE_IN_CENTS,
  referenceScenario,
} from '#tests/support/reference-example';
import { required } from '#tests/support/required';

const TWENTY_PERCENT_IN_BASIS_POINTS = 2000;
const TWENTY_FIVE_PERCENT_IN_BASIS_POINTS = 2500;
const LOSING_BID_IN_CENTS = 11_000_000;
const SALE_PRICE_IN_CENTS = 100;
const COMMISSION_IN_BASIS_POINTS = 500;
const INCOME_TAX_IN_BASIS_POINTS = 1500;
const EVALUATION_LIMIT = 15;

test('calls the reference example worthwhile at a target of 20%', () => {
  expect(
    judgeLot(referenceScenario(), REFERENCE_BID_IN_CENTS, TWENTY_PERCENT_IN_BASIS_POINTS),
  ).toStrictEqual({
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
  expect({ maximum: judgment.maximumBidInCents, verdict: judgment.verdict }).toStrictEqual({
    maximum: 7_443_021,
    verdict: Verdict.BELOW_TARGET,
  });
});

function countedScenario(scenario: Scenario): CountedScenario {
  let evaluationCount = 0;
  return {
    count: () => evaluationCount,
    scenario: Object.defineProperty({ ...scenario }, 'monthsToSale', {
      get: () => {
        evaluationCount += 1;
        return REFERENCE_MONTHS_TO_SALE;
      },
    }),
  };
}

test('finds the largest bid whose rounded return reaches the target, in a few evaluations', () => {
  const scenario = referenceScenario({
    costLines: [
      aggregateLine(),
      costLine({
        kind: CostLineKind.PERCENTAGE_OF_BID,
        rateInBasisPoints: COMMISSION_IN_BASIS_POINTS,
      }),
      costLine({ kind: CostLineKind.INCOME_TAX, rateInBasisPoints: INCOME_TAX_IN_BASIS_POINTS }),
    ],
  });
  for (const target of [
    0,
    1,
    TWENTY_PERCENT_IN_BASIS_POINTS,
    TWENTY_FIVE_PERCENT_IN_BASIS_POINTS,
  ]) {
    const counted = countedScenario(scenario);
    const judgment = judgeLot(counted.scenario, REFERENCE_BID_IN_CENTS, target);
    expect(counted.count()).toBeGreaterThan(0);
    expect(counted.count()).toBeLessThanOrEqual(EVALUATION_LIMIT);
    expect(judgment.maximumBidInCents).toBe(
      largestSatisfying(0, REFERENCE_SALE_PRICE_IN_CENTS, (bidInCents) => {
        const { result } = evaluateScenario(scenario, bidInCents);
        return required(result?.returnOnTotalCostInBasisPoints) >= target;
      }),
    );
  }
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
  ).toStrictEqual([Verdict.WORTHWHILE, Verdict.BELOW_TARGET, Verdict.INCOMPLETE, Verdict.LOSS]);
});

type CountedScenario = { count: () => number; scenario: Scenario };
