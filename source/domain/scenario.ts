import type { InferOutput } from 'valibot';
import { array, enum_, nullable, number, object, pipe, readonly, string } from 'valibot';
import type { CostLine } from '#source/domain/cost-line';
import {
  CostGroup,
  CostLineKind,
  CostTiming,
  incomeTaxAmount,
  isAggregateKind,
  isCarryingCost,
  isPaidBeforeSale,
  lineAmountBeforeTax,
  lineParameter,
} from '#source/domain/cost-line';
import { EvidenceClass } from '#source/domain/evidence';
import { ratioInBasisPoints } from '#source/domain/money';

export enum ScenarioInput {
  COST_LINE = 'cost-line',
  MONTHS_TO_SALE = 'months-to-sale',
  SALE_PRICE = 'sale-price',
}

export function missingInputs(scenario: Scenario): readonly MissingInput[] {
  const missing: MissingInput[] = [];
  if (scenario.salePriceInCents == null) {
    missing.push({ input: ScenarioInput.SALE_PRICE, label: '' });
  }
  const hasMonthlyLine = scenario.costLines.some((line) => line.kind === CostLineKind.MONTHLY);
  if (hasMonthlyLine && scenario.monthsToSale == null) {
    missing.push({ input: ScenarioInput.MONTHS_TO_SALE, label: '' });
  }
  for (const line of scenario.costLines) {
    if (lineParameter(line) == null) {
      missing.push({ input: ScenarioInput.COST_LINE, label: line.label });
    }
  }
  return missing;
}

export function evaluateScenario(scenario: Scenario, bidInCents: number): ScenarioEvaluation {
  const missing = missingInputs(scenario);
  const salePriceInCents = scenario.salePriceInCents;
  if (missing.length > 0 || salePriceInCents == null) {
    return { missingInputs: missing, result: null };
  }
  return { missingInputs: [], result: calculate(scenario, salePriceInCents, bidInCents) };
}

export function profitAt(scenario: Scenario, bidInCents: number): number {
  return evaluateScenario(scenario, bidInCents).result?.profitInCents ?? Number.NEGATIVE_INFINITY;
}

export function withSalePrice(scenario: Scenario, salePriceInCents: number): Scenario {
  return { ...scenario, salePriceInCents };
}

export function withExtraCost(scenario: Scenario, amountInCents: number): Scenario {
  const extraLine: CostLine = {
    amountInCents,
    evidence: { evidenceClass: EvidenceClass.HYPOTHESIS, source: '' },
    group: CostGroup.RENOVATION,
    isItemized: false,
    kind: CostLineKind.FIXED,
    label: '',
    rateInBasisPoints: null,
    timing: CostTiming.BEFORE_SALE,
  };
  return { ...scenario, costLines: [...scenario.costLines, extraLine] };
}

function calculate(
  scenario: Scenario,
  salePriceInCents: number,
  bidInCents: number,
): ScenarioResult {
  const { costLines } = scenario;
  const context = { bidInCents, monthsToSale: scenario.monthsToSale ?? 0, salePriceInCents };
  const lineAmountsInCents: number[] = [];
  let itemizedInCents = 0;
  for (const line of costLines) {
    const amount = lineAmountBeforeTax(line, context);
    itemizedInCents += line.isItemized ? amount : 0;
    lineAmountsInCents.push(amount);
  }
  let leftToCoverInCents = itemizedInCents;
  let costBeforeTaxInCents = 0;
  let carryingInCents = 0;
  for (const [index, line] of costLines.entries()) {
    let amount = lineAmountsInCents[index] ?? 0;
    if (isAggregateKind(line.kind)) {
      const coveredInCents = Math.min(amount, leftToCoverInCents);
      leftToCoverInCents -= coveredInCents;
      amount -= coveredInCents;
      lineAmountsInCents[index] = amount;
    }
    costBeforeTaxInCents += amount;
    carryingInCents += isCarryingCost(line.group) ? amount : 0;
  }
  const profitBeforeTaxInCents = salePriceInCents - bidInCents - costBeforeTaxInCents;
  const taxableGainInCents = profitBeforeTaxInCents + carryingInCents;
  let incomeTaxInCents = 0;
  let cashBeforeSaleInCents = bidInCents;
  for (const [index, line] of costLines.entries()) {
    const taxInCents = incomeTaxAmount(line, taxableGainInCents);
    const amount = (lineAmountsInCents[index] ?? 0) + taxInCents;
    lineAmountsInCents[index] = amount;
    incomeTaxInCents += taxInCents;
    cashBeforeSaleInCents += isPaidBeforeSale(line.timing) ? amount : 0;
  }
  const totalCostInCents = bidInCents + costBeforeTaxInCents + incomeTaxInCents;
  const profitInCents = salePriceInCents - totalCostInCents;
  return {
    bidInCents,
    cashBeforeSaleInCents,
    costBeforeTaxInCents,
    incomeTaxInCents,
    itemizedInCents,
    lineAmountsInCents,
    profitBeforeTaxInCents,
    profitInCents,
    returnOnBidInBasisPoints: ratioInBasisPoints(profitInCents, bidInCents),
    returnOnTotalCostInBasisPoints: ratioInBasisPoints(profitInCents, totalCostInCents),
    salePriceInCents,
    totalCostInCents,
  };
}

export const missingInputSchema = object({ input: enum_(ScenarioInput), label: string() });
export const scenarioResultSchema = object({
  bidInCents: number(),
  cashBeforeSaleInCents: number(),
  costBeforeTaxInCents: number(),
  incomeTaxInCents: number(),
  itemizedInCents: number(),
  lineAmountsInCents: pipe(array(number()), readonly()),
  profitBeforeTaxInCents: number(),
  profitInCents: number(),
  returnOnBidInBasisPoints: nullable(number()),
  returnOnTotalCostInBasisPoints: nullable(number()),
  salePriceInCents: number(),
  totalCostInCents: number(),
});
export const scenarioEvaluationSchema = object({
  missingInputs: pipe(array(missingInputSchema), readonly()),
  result: nullable(scenarioResultSchema),
});

export type Scenario = {
  costLines: readonly CostLine[];
  monthsToSale: number | null;
  salePriceInCents: number | null;
  targetProfitInCents: number;
};

export type MissingInput = InferOutput<typeof missingInputSchema>;

export type ScenarioEvaluation = InferOutput<typeof scenarioEvaluationSchema>;

export type ScenarioResult = InferOutput<typeof scenarioResultSchema>;
