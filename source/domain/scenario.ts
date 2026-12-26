import type { InferOutput } from 'valibot';
import { enum_, nullable, number, object, string } from 'valibot';
import type { CostLine, LineContext } from '#source/domain/cost-line';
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
import { listSchema } from '#source/domain/list-schema';
import { ratioInBasisPoints } from '#source/domain/money';
import { totalOf } from '#source/domain/total';

export enum ScenarioInput {
  COST_LINE = 'cost-line',
  MONTHS_TO_SALE = 'months-to-sale',
  SALE_PRICE = 'sale-price',
}

export function missingInputs(scenario: Scenario): ReadonlyArray<MissingInput> {
  const missing: MissingInput[] = [];
  if (scenario.salePriceInCents == null) {
    missing.push({ input: ScenarioInput.SALE_PRICE, label: '' });
  }
  const hasMonthlyLine = scenario.costLines.some((line) => line.kind === CostLineKind.MONTHLY);
  if (hasMonthlyLine && scenario.monthsToSale == null) {
    missing.push({ input: ScenarioInput.MONTHS_TO_SALE, label: '' });
  }
  for (const line of scenario.costLines) {
    if (lineParameter(line) != null) {
      continue;
    }
    missing.push({ input: ScenarioInput.COST_LINE, label: line.label });
  }
  return missing;
}

export function evaluateScenario(scenario: Scenario, bidInCents: number): ScenarioEvaluation {
  const missing = missingInputs(scenario);
  const { salePriceInCents } = scenario;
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
  const { carryingInCents, costBeforeTaxInCents, itemizedInCents, untaxedInCents } =
    amountsBeforeTax(costLines, context);
  const profitBeforeTaxInCents = salePriceInCents - bidInCents - costBeforeTaxInCents;
  const taxesInCents = costLines.map((line) =>
    incomeTaxAmount(line, profitBeforeTaxInCents + carryingInCents),
  );
  const incomeTaxInCents = totalOf(taxesInCents);
  const lineAmountsInCents = untaxedInCents.map(
    (amount, index) => amount + (taxesInCents[index] ?? 0),
  );
  const totalCostInCents = bidInCents + costBeforeTaxInCents + incomeTaxInCents;
  const profitInCents = salePriceInCents - totalCostInCents;
  return {
    bidInCents,
    cashBeforeSaleInCents: bidInCents + paidBeforeSale(costLines, lineAmountsInCents),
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

function amountsBeforeTax(
  costLines: ReadonlyArray<CostLine>,
  context: LineContext,
): AmountsBeforeTax {
  const typedInCents = costLines.map((line) => lineAmountBeforeTax(line, context));
  const itemizedInCents = totalOf(
    typedInCents.map((amount, index) => (costLines[index]?.isItemized === true ? amount : 0)),
  );
  const untaxedInCents: number[] = [];
  let leftToCoverInCents = itemizedInCents;
  let carryingInCents = 0;
  for (const [index, line] of costLines.entries()) {
    const typedAmount = typedInCents[index] ?? 0;
    const coveredInCents = isAggregateKind(line.kind)
      ? Math.min(typedAmount, leftToCoverInCents)
      : 0;
    const amount = typedAmount - coveredInCents;
    leftToCoverInCents -= coveredInCents;
    carryingInCents += isCarryingCost(line.group) ? amount : 0;
    untaxedInCents.push(amount);
  }
  return {
    carryingInCents,
    costBeforeTaxInCents: totalOf(untaxedInCents),
    itemizedInCents,
    untaxedInCents,
  };
}

function paidBeforeSale(
  costLines: ReadonlyArray<CostLine>,
  amountsInCents: ReadonlyArray<number>,
): number {
  return totalOf(
    amountsInCents.map((amount, index) => {
      const line = costLines[index];
      return line != null && isPaidBeforeSale(line.timing) ? amount : 0;
    }),
  );
}

export const missingInputSchema = object({ input: enum_(ScenarioInput), label: string() });
export const scenarioResultSchema = object({
  bidInCents: number(),
  cashBeforeSaleInCents: number(),
  costBeforeTaxInCents: number(),
  incomeTaxInCents: number(),
  itemizedInCents: number(),
  lineAmountsInCents: listSchema(number()),
  profitBeforeTaxInCents: number(),
  profitInCents: number(),
  returnOnBidInBasisPoints: nullable(number()),
  returnOnTotalCostInBasisPoints: nullable(number()),
  salePriceInCents: number(),
  totalCostInCents: number(),
});
export const scenarioEvaluationSchema = object({
  missingInputs: listSchema(missingInputSchema),
  result: nullable(scenarioResultSchema),
});

type AmountsBeforeTax = {
  carryingInCents: number;
  costBeforeTaxInCents: number;
  itemizedInCents: number;
  untaxedInCents: ReadonlyArray<number>;
};

export type MissingInput = InferOutput<typeof missingInputSchema>;

export type Scenario = {
  costLines: ReadonlyArray<CostLine>;
  monthsToSale: number | null;
  salePriceInCents: number | null;
  targetProfitInCents: number;
};

export type ScenarioEvaluation = InferOutput<typeof scenarioEvaluationSchema>;

export type ScenarioResult = InferOutput<typeof scenarioResultSchema>;
