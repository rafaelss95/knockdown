import { expect, test } from "vitest";
import {
  annualizedReturn,
  caseScenario,
  caseSettings,
  pessimisticProfit,
  ScenarioCase,
  scenarioCases,
} from "#source/domain/scenario-cases.ts";
import { judgeLot, losesInPessimisticCase, Verdict } from "#source/domain/verdict.ts";
import { REFERENCE_BID_IN_CENTS, referenceScenario } from "#tests/support/reference-example.ts";

const YEAR = 12;
const TWO_YEARS = 24;
const TWENTY_ONE_PERCENT = 2100;
const TEN_PERCENT = 1000;
const WHOLE = 10_000;
const RISKY_BID_IN_CENTS = 9_000_000;
const PESSIMISTIC_LOSS_IN_CENTS = -207_411;

test("shows the optimistic, likely, and pessimistic cases of the reference example", () => {
  expect(scenarioCases(referenceScenario(), REFERENCE_BID_IN_CENTS)).toEqual([
    {
      annualizedReturnInBasisPoints: 3668,
      monthsToSale: 9,
      profitInCents: 2_961_911,
      returnOnTotalCostInBasisPoints: 2641,
      salePriceInCents: 14_175_000,
      scenarioCase: ScenarioCase.OPTIMISTIC,
      totalCostInCents: 11_213_089,
    },
    {
      annualizedReturnInBasisPoints: 2040,
      monthsToSale: 12,
      profitInCents: 2_286_911,
      returnOnTotalCostInBasisPoints: 2040,
      salePriceInCents: 13_500_000,
      scenarioCase: ScenarioCase.LIKELY,
      totalCostInCents: 11_213_089,
    },
    {
      annualizedReturnInBasisPoints: 550,
      monthsToSale: 18,
      profitInCents: 936_911,
      returnOnTotalCostInBasisPoints: 836,
      salePriceInCents: 12_150_000,
      scenarioCase: ScenarioCase.PESSIMISTIC,
      totalCostInCents: 11_213_089,
    },
  ]);
  expect(caseSettings()).toEqual({
    optimisticFewerMonths: 3,
    optimisticSaleRiseInBasisPoints: 500,
    pessimisticExtraMonths: 6,
    pessimisticSaleDropInBasisPoints: 1000,
  });
});

test("keeps missing values missing and never goes below one month", () => {
  const short = caseScenario(referenceScenario({ monthsToSale: 2 }), ScenarioCase.OPTIMISTIC);
  expect(short.monthsToSale).toBe(1);
  const unknown = referenceScenario({ monthsToSale: null, salePriceInCents: null });
  expect(caseScenario(unknown, ScenarioCase.PESSIMISTIC)).toMatchObject({
    monthsToSale: null,
    salePriceInCents: null,
  });
  expect(scenarioCases(unknown, REFERENCE_BID_IN_CENTS)).toEqual([]);
  expect(pessimisticProfit(unknown, REFERENCE_BID_IN_CENTS)).toBeNull();
});

test("compounds the return into a yearly rate", () => {
  expect(annualizedReturn(TWENTY_ONE_PERCENT, YEAR)).toBe(TWENTY_ONE_PERCENT);
  expect(annualizedReturn(TWENTY_ONE_PERCENT, TWO_YEARS)).toBe(TEN_PERCENT);
  expect(annualizedReturn(null, YEAR)).toBeNull();
  expect(annualizedReturn(TEN_PERCENT, null)).toBeNull();
  expect(annualizedReturn(TEN_PERCENT, 0)).toBeNull();
  expect(annualizedReturn(-WHOLE, YEAR)).toBeNull();
});

test("calls a worthwhile lot that loses money in the pessimistic case a risk to weigh", () => {
  const judgment = judgeLot(referenceScenario(), RISKY_BID_IN_CENTS, 0);
  expect(judgment).toMatchObject({
    pessimisticProfitInCents: PESSIMISTIC_LOSS_IN_CENTS,
    verdict: Verdict.AT_RISK,
  });
  expect(losesInPessimisticCase(judgment)).toBe(true);
  expect(losesInPessimisticCase(judgeLot(referenceScenario(), REFERENCE_BID_IN_CENTS, 0))).toBe(
    false,
  );
});
