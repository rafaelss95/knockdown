import type { Scenario } from '#source/domain/scenario';
import { percentageOfAmount, wholeInBasisPoints } from '#source/domain/money';
import { evaluateScenario } from '#source/domain/scenario';

const MONTHS_PER_YEAR = 12;
const OPTIMISTIC_SALE_RISE_IN_BASIS_POINTS = 500;
const OPTIMISTIC_FEWER_MONTHS = 3;
const PESSIMISTIC_SALE_DROP_IN_BASIS_POINTS = 1000;
const PESSIMISTIC_EXTRA_MONTHS = 6;
const SHORTEST_MONTHS = 1;

export enum ScenarioCase {
  LIKELY = 'likely',
  OPTIMISTIC = 'optimistic',
  PESSIMISTIC = 'pessimistic',
}

const caseOrder = [ScenarioCase.OPTIMISTIC, ScenarioCase.LIKELY, ScenarioCase.PESSIMISTIC] as const;
export const caseSettings: CaseSettings = {
  optimisticFewerMonths: OPTIMISTIC_FEWER_MONTHS,
  optimisticSaleRiseInBasisPoints: OPTIMISTIC_SALE_RISE_IN_BASIS_POINTS,
  pessimisticExtraMonths: PESSIMISTIC_EXTRA_MONTHS,
  pessimisticSaleDropInBasisPoints: PESSIMISTIC_SALE_DROP_IN_BASIS_POINTS,
};

export function caseScenario(scenario: Scenario, scenarioCase: ScenarioCase): Scenario {
  switch (scenarioCase) {
    case ScenarioCase.LIKELY:
      return scenario;
    case ScenarioCase.OPTIMISTIC:
      return shiftedScenario(
        scenario,
        wholeInBasisPoints() + OPTIMISTIC_SALE_RISE_IN_BASIS_POINTS,
        -OPTIMISTIC_FEWER_MONTHS,
      );
    case ScenarioCase.PESSIMISTIC:
      return shiftedScenario(
        scenario,
        wholeInBasisPoints() - PESSIMISTIC_SALE_DROP_IN_BASIS_POINTS,
        PESSIMISTIC_EXTRA_MONTHS,
      );
  }
}

export function scenarioCases(scenario: Scenario, bidInCents: number): CaseRow[] {
  const rows: CaseRow[] = [];
  for (const scenarioCase of caseOrder) {
    const shifted = caseScenario(scenario, scenarioCase);
    const { result } = evaluateScenario(shifted, bidInCents);
    if (result == null) {
      return [];
    }
    rows.push({
      annualizedReturnInBasisPoints: annualizedReturn(
        result.returnOnTotalCostInBasisPoints,
        shifted.monthsToSale,
      ),
      monthsToSale: shifted.monthsToSale,
      profitInCents: result.profitInCents,
      returnOnTotalCostInBasisPoints: result.returnOnTotalCostInBasisPoints,
      salePriceInCents: result.salePriceInCents,
      scenarioCase,
      totalCostInCents: result.totalCostInCents,
    });
  }
  return rows;
}

export function pessimisticProfit(scenario: Scenario, bidInCents: number): number | null {
  const { result } = evaluateScenario(caseScenario(scenario, ScenarioCase.PESSIMISTIC), bidInCents);
  return result?.profitInCents ?? null;
}

export function annualizedReturn(
  returnInBasisPoints: number | null,
  monthsToSale: number | null,
): number | null {
  if (returnInBasisPoints == null || monthsToSale == null || monthsToSale <= 0) {
    return null;
  }
  const growth = 1 + returnInBasisPoints / wholeInBasisPoints();
  if (growth <= 0) {
    return null;
  }
  return Math.round((growth ** (MONTHS_PER_YEAR / monthsToSale) - 1) * wholeInBasisPoints());
}

function shiftedScenario(
  scenario: Scenario,
  shareOfSalePriceInBasisPoints: number,
  monthShift: number,
): Scenario {
  return {
    ...scenario,
    monthsToSale:
      scenario.monthsToSale == null
        ? null
        : Math.max(SHORTEST_MONTHS, scenario.monthsToSale + monthShift),
    salePriceInCents:
      scenario.salePriceInCents == null
        ? null
        : percentageOfAmount(scenario.salePriceInCents, shareOfSalePriceInBasisPoints),
  };
}

export type CaseRow = {
  readonly annualizedReturnInBasisPoints: number | null;
  readonly monthsToSale: number | null;
  readonly profitInCents: number;
  readonly returnOnTotalCostInBasisPoints: number | null;
  readonly salePriceInCents: number;
  readonly scenarioCase: ScenarioCase;
  readonly totalCostInCents: number;
};

export type CaseSettings = {
  readonly optimisticFewerMonths: number;
  readonly optimisticSaleRiseInBasisPoints: number;
  readonly pessimisticExtraMonths: number;
  readonly pessimisticSaleDropInBasisPoints: number;
};
