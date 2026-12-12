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
  const context = { bidInCents, monthsToSale: scenario.monthsToSale ?? 0, salePriceInCents };
  const lineAmounts = scenario.costLines.map((line) => lineAmountBeforeTax(line, context));
  const itemizedInCents = scenario.costLines.reduce(
    (accumulator, line, index) =>
      line.isItemized ? accumulator + (lineAmounts[index] ?? 0) : accumulator,
    0,
  );
  const amountsBeforeTax = withoutItemized(scenario.costLines, lineAmounts, itemizedInCents);
  const costBeforeTaxInCents = total(amountsBeforeTax);
  const profitBeforeTaxInCents = salePriceInCents - bidInCents - costBeforeTaxInCents;
  let carryingInCents = 0;
  for (const [index, line] of scenario.costLines.entries()) {
    if (!isCarryingCost(line.group)) {
      continue;
    }
    carryingInCents += amountsBeforeTax[index] ?? 0;
  }
  const taxableGainInCents = profitBeforeTaxInCents + carryingInCents;
  const lineAmountsInCents = scenario.costLines.map(
    (line, index) => (amountsBeforeTax[index] ?? 0) + incomeTaxAmount(line, taxableGainInCents),
  );
  const incomeTaxInCents = total(lineAmountsInCents) - costBeforeTaxInCents;
  const totalCostInCents = bidInCents + costBeforeTaxInCents + incomeTaxInCents;
  const profitInCents = salePriceInCents - totalCostInCents;
  let cashBeforeSaleInCents = bidInCents;
  for (const [index, line] of scenario.costLines.entries()) {
    if (isPaidBeforeSale(line.timing)) {
      cashBeforeSaleInCents += lineAmountsInCents[index] ?? 0;
    }
  }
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

function withoutItemized(
  lines: readonly CostLine[],
  amounts: readonly number[],
  itemizedInCents: number,
): number[] {
  let leftToCoverInCents = itemizedInCents;
  const adjusted: number[] = [];
  for (const [index, amount] of amounts.entries()) {
    const line = lines[index];
    if (line == null || !isAggregateKind(line.kind)) {
      adjusted.push(amount);
      continue;
    }
    const coveredInCents = Math.min(amount, leftToCoverInCents);
    leftToCoverInCents -= coveredInCents;
    adjusted.push(amount - coveredInCents);
  }
  return adjusted;
}

function total(amounts: readonly number[]): number {
  return amounts.reduce((accumulator, amount) => accumulator + amount, 0);
}

export type MissingInput = { readonly input: ScenarioInput; readonly label: string };

export type Scenario = {
  readonly costLines: readonly CostLine[];
  readonly monthsToSale: number | null;
  readonly plannedBidInCents: number | null;
  readonly salePriceInCents: number | null;
  readonly targetProfitInCents: number;
};

export type ScenarioEvaluation = {
  readonly missingInputs: readonly MissingInput[];
  readonly result: ScenarioResult | null;
};

export type ScenarioResult = {
  readonly bidInCents: number;
  readonly cashBeforeSaleInCents: number;
  readonly costBeforeTaxInCents: number;
  readonly incomeTaxInCents: number;
  readonly itemizedInCents: number;
  readonly lineAmountsInCents: readonly number[];
  readonly profitBeforeTaxInCents: number;
  readonly profitInCents: number;
  readonly returnOnBidInBasisPoints: number | null;
  readonly returnOnTotalCostInBasisPoints: number | null;
  readonly salePriceInCents: number;
  readonly totalCostInCents: number;
};
