import type { Scenario, ScenarioResult } from "#source/domain/scenario.ts";
import { largestSatisfying } from "#source/domain/bisection.ts";
import { ratioInBasisPoints } from "#source/domain/money.ts";
import {
  evaluateScenario,
  missingInputs,
  profitAt,
  withExtraCost,
  withSalePrice,
} from "#source/domain/scenario.ts";

export function returnCeiling(scenario: Scenario): number | null {
  const salePriceInCents = scenario.salePriceInCents;
  if (salePriceInCents == null || missingInputs(scenario).length > 0) {
    return null;
  }
  return largestSatisfying(
    0,
    salePriceInCents,
    (bidInCents) => profitAt(scenario, bidInCents) >= scenario.targetProfitInCents,
  );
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
  const drop = largestSatisfying(
    0,
    result.salePriceInCents,
    (amountInCents) =>
      profitAt(
        withSalePrice(scenario, result.salePriceInCents - amountInCents),
        result.bidInCents,
      ) >= 0,
  );
  if (drop == null) {
    return null;
  }
  return ratioInBasisPoints(drop, result.salePriceInCents);
}

function costRise(scenario: Scenario, result: ScenarioResult): number | null {
  const extra = largestSatisfying(
    0,
    result.salePriceInCents,
    (amountInCents) => profitAt(withExtraCost(scenario, amountInCents), result.bidInCents) >= 0,
  );
  if (extra == null) {
    return null;
  }
  return ratioInBasisPoints(extra, result.totalCostInCents - result.bidInCents);
}

export type BreakEvenPoints = {
  bidLimitInCents: number | null;
  costRiseInBasisPoints: number | null;
  saleDropInBasisPoints: number | null;
};
