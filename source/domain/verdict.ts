import type { InferOutput } from 'valibot';
import { boolean, enum_, nullable, number, object } from 'valibot';
import type { Scenario, ScenarioResult } from '#source/domain/scenario';
import { largestAtLeast } from '#source/domain/bisection';
import { listSchema } from '#source/domain/list-schema';
import { WHOLE_IN_BASIS_POINTS } from '#source/domain/money';
import { evaluateScenario, missingInputSchema } from '#source/domain/scenario';
import { pessimisticProfit } from '#source/domain/scenario-cases';

const HALF_BASIS_POINT = 0.5;

export enum Verdict {
  AT_RISK = 'at-risk',
  BELOW_TARGET = 'below-target',
  INCOMPLETE = 'incomplete',
  LOSS = 'loss',
  WORTHWHILE = 'worthwhile',
}

const verdictOrder = [
  Verdict.WORTHWHILE,
  Verdict.BELOW_TARGET,
  Verdict.AT_RISK,
  Verdict.INCOMPLETE,
  Verdict.LOSS,
] as const;

export function verdictRank(verdict: Verdict): number {
  return verdictOrder.indexOf(verdict);
}

export function withRisk(judgment: Judgment, isRisky: boolean): Judgment {
  const isProfitable =
    judgment.verdict === Verdict.WORTHWHILE || judgment.verdict === Verdict.BELOW_TARGET;
  return isRisky && isProfitable ? { ...judgment, verdict: Verdict.AT_RISK } : judgment;
}

export function judgeLot(
  scenario: Scenario,
  bidInCents: number | null,
  targetReturnInBasisPoints: number | null,
): Judgment {
  return withMaximumBid(scenario, quickJudgment(scenario, bidInCents, targetReturnInBasisPoints));
}

export function withMaximumBid(scenario: Scenario, judgment: Judgment): Judgment {
  const { salePriceInCents } = scenario;
  if (
    judgment.bidInCents == null ||
    judgment.missingInputs.length > 0 ||
    salePriceInCents == null
  ) {
    return judgment;
  }
  return {
    ...judgment,
    maximumBidInCents: maximumBidForTarget(
      scenario,
      salePriceInCents,
      judgment.targetReturnInBasisPoints,
    ),
  };
}

export function quickJudgment(
  scenario: Scenario,
  bidInCents: number | null,
  targetReturnInBasisPoints: number | null,
): Judgment {
  const judgment: Judgment = {
    bidInCents,
    isPessimisticLoss: false,
    maximumBidInCents: null,
    missingInputs: [],
    pessimisticProfitInCents: null,
    returnOnTotalCostInBasisPoints: null,
    targetReturnInBasisPoints,
    verdict: Verdict.INCOMPLETE,
  };
  if (bidInCents == null) {
    return judgment;
  }
  const evaluation = evaluateScenario(scenario, bidInCents);
  if (evaluation.result == null) {
    return { ...judgment, missingInputs: evaluation.missingInputs };
  }
  const verdict = verdictOf(evaluation.result, targetReturnInBasisPoints);
  const returned = {
    ...judgment,
    returnOnTotalCostInBasisPoints: evaluation.result.returnOnTotalCostInBasisPoints,
    verdict,
  };
  switch (verdict) {
    case Verdict.AT_RISK:
    case Verdict.BELOW_TARGET:
    case Verdict.INCOMPLETE:
    case Verdict.LOSS:
      return returned;
    case Verdict.WORTHWHILE:
      break;
  }
  const pessimisticProfitInCents = pessimisticProfit(scenario, bidInCents);
  const isPessimisticLoss = pessimisticProfitInCents != null && pessimisticProfitInCents < 0;
  return {
    ...returned,
    isPessimisticLoss,
    pessimisticProfitInCents,
    verdict: isPessimisticLoss ? Verdict.AT_RISK : Verdict.WORTHWHILE,
  };
}

function verdictOf(result: ScenarioResult, targetReturnInBasisPoints: number | null): Verdict {
  if (result.profitInCents < 0) {
    return Verdict.LOSS;
  }
  const returnInBasisPoints = result.returnOnTotalCostInBasisPoints;
  if (targetReturnInBasisPoints == null || returnInBasisPoints == null) {
    return Verdict.INCOMPLETE;
  }
  return returnInBasisPoints >= targetReturnInBasisPoints
    ? Verdict.WORTHWHILE
    : Verdict.BELOW_TARGET;
}

function maximumBidForTarget(
  scenario: Scenario,
  salePriceInCents: number,
  targetReturnInBasisPoints: number | null,
): number | null {
  if (targetReturnInBasisPoints == null) {
    return null;
  }
  return largestAtLeast(0, salePriceInCents, 0, (candidateInCents) =>
    returnMargin(scenario, candidateInCents, targetReturnInBasisPoints),
  );
}

function returnMargin(
  scenario: Scenario,
  bidInCents: number,
  targetReturnInBasisPoints: number,
): number {
  const { result } = evaluateScenario(scenario, bidInCents);
  const returnInBasisPoints = result?.returnOnTotalCostInBasisPoints ?? null;
  if (result == null || returnInBasisPoints == null) {
    return Number.NEGATIVE_INFINITY;
  }
  const lowestRoundedToTarget = targetReturnInBasisPoints - HALF_BASIS_POINT;
  const margin =
    result.profitInCents * WHOLE_IN_BASIS_POINTS - result.totalCostInCents * lowestRoundedToTarget;
  return returnInBasisPoints >= targetReturnInBasisPoints
    ? Math.max(margin, 0)
    : Math.min(margin, -1);
}

export const judgmentSchema = object({
  bidInCents: nullable(number()),
  isPessimisticLoss: boolean(),
  maximumBidInCents: nullable(number()),
  missingInputs: listSchema(missingInputSchema),
  pessimisticProfitInCents: nullable(number()),
  returnOnTotalCostInBasisPoints: nullable(number()),
  targetReturnInBasisPoints: nullable(number()),
  verdict: enum_(Verdict),
});

export type Judgment = InferOutput<typeof judgmentSchema>;
