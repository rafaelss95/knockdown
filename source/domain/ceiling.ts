import type { InferOutput } from 'valibot';
import { nullable, number, object } from 'valibot';
import type { Scenario, ScenarioResult } from '#source/domain/scenario';
import { largestAtLeast } from '#source/domain/bisection';
import { ratioInBasisPoints } from '#source/domain/money';
import {
  evaluateScenario,
  missingInputs,
  profitAt,
  withExtraCost,
  withSalePrice,
} from '#source/domain/scenario';

export function returnCeiling(scenario: Scenario): number | null {
  const salePriceInCents = scenario.salePriceInCents;
  if (salePriceInCents == null || missingInputs(scenario).length > 0) {
    return null;
  }
  return largestAtLeast(0, salePriceInCents, scenario.targetProfitInCents, (bidInCents) =>
    profitAt(scenario, bidInCents),
  );
}

export function hasReturnCeiling(scenario: Scenario): boolean {
  return profitAt(scenario, 0) >= scenario.targetProfitInCents;
}

export function bidLimit(scenario: Scenario): number | null {
  return returnCeiling({ ...scenario, targetProfitInCents: 0 });
}

export function breakEvenPoints(scenario: Scenario, bidInCents: number): BreakEvenPoints | null {
  const result = evaluateScenario(scenario, bidInCents).result;
  if (result == null) {
    return null;
  }
  return {
    bidLimitInCents: bidLimit(scenario),
    costRiseInBasisPoints: costRise(scenario, result),
    saleDropInBasisPoints: saleDrop(scenario, result),
  };
}

function saleDrop(scenario: Scenario, result: ScenarioResult): number | null {
  const drop = largestAtLeast(0, result.salePriceInCents, 0, (amountInCents) =>
    profitAt(withSalePrice(scenario, result.salePriceInCents - amountInCents), result.bidInCents),
  );
  if (drop == null) {
    return null;
  }
  return ratioInBasisPoints(drop, result.salePriceInCents);
}

function costRise(scenario: Scenario, result: ScenarioResult): number | null {
  const extra = largestAtLeast(0, result.salePriceInCents, 0, (amountInCents) =>
    profitAt(withExtraCost(scenario, amountInCents), result.bidInCents),
  );
  if (extra == null) {
    return null;
  }
  return ratioInBasisPoints(extra, result.totalCostInCents - result.bidInCents);
}

export const breakEvenPointsSchema = object({
  bidLimitInCents: nullable(number()),
  costRiseInBasisPoints: nullable(number()),
  saleDropInBasisPoints: nullable(number()),
});

export type BreakEvenPoints = InferOutput<typeof breakEvenPointsSchema>;
