import type { InferOutput } from 'valibot';
import { nullable, number, object } from 'valibot';
import type { Scenario, ScenarioResult } from '#source/domain/scenario';
import { CostLineKind } from '#source/domain/cost-line';
import { percentageOfAmount, WHOLE_IN_BASIS_POINTS } from '#source/domain/money';
import { evaluateScenario, withSalePrice } from '#source/domain/scenario';

const SALE_PRICE_STEP_IN_BASIS_POINTS = 1000;
const SALE_PRICE_STEPS_BELOW_BASE = 2;
const SALE_PRICE_STEPS_ABOVE_BASE = 1;
const MONTHS_PER_STEP = 6;
const MONTH_STEP_COUNT = 3;

export function salePriceSensitivity(
  scenario: Scenario,
  bidInCents: number,
): ReadonlyArray<SensitivityRow> {
  const basePriceInCents = scenario.salePriceInCents;
  if (basePriceInCents == null) {
    return [];
  }
  const rows: SensitivityRow[] = [];
  for (let step = -SALE_PRICE_STEPS_BELOW_BASE; step <= SALE_PRICE_STEPS_ABOVE_BASE; step += 1) {
    const shareInBasisPoints = WHOLE_IN_BASIS_POINTS + step * SALE_PRICE_STEP_IN_BASIS_POINTS;
    const salePriceInCents = percentageOfAmount(basePriceInCents, shareInBasisPoints);
    const { result } = evaluateScenario(withSalePrice(scenario, salePriceInCents), bidInCents);
    if (result == null) {
      return [];
    }
    rows.push(rowFrom(result, scenario.monthsToSale ?? 0, shareInBasisPoints));
  }
  return rows;
}

export function monthsSensitivity(
  scenario: Scenario,
  bidInCents: number,
): ReadonlyArray<SensitivityRow> {
  if (!scenario.costLines.some((line) => line.kind === CostLineKind.MONTHLY)) {
    return [];
  }
  const rows: SensitivityRow[] = [];
  for (let step = 1; step <= MONTH_STEP_COUNT; step += 1) {
    const monthsToSale = step * MONTHS_PER_STEP;
    const { result } = evaluateScenario({ ...scenario, monthsToSale }, bidInCents);
    if (result == null) {
      return [];
    }
    rows.push(rowFrom(result, monthsToSale, WHOLE_IN_BASIS_POINTS));
  }
  return rows;
}

function rowFrom(
  result: ScenarioResult,
  monthsToSale: number,
  shareOfSalePriceInBasisPoints: number,
): SensitivityRow {
  return {
    monthsToSale,
    profitInCents: result.profitInCents,
    returnOnTotalCostInBasisPoints: result.returnOnTotalCostInBasisPoints,
    salePriceInCents: result.salePriceInCents,
    shareOfSalePriceInBasisPoints,
  };
}

export const sensitivityRowSchema = object({
  monthsToSale: number(),
  profitInCents: number(),
  returnOnTotalCostInBasisPoints: nullable(number()),
  salePriceInCents: number(),
  shareOfSalePriceInBasisPoints: number(),
});

export type SensitivityRow = InferOutput<typeof sensitivityRowSchema>;
