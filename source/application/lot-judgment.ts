import type { InferOutput } from 'valibot';
import { nullable, number, object, string } from 'valibot';
import type { CheckedSaleTerms } from '#source/application/ports';
import type {
  GroupAssumptions,
  Opportunity,
  StoredDebt,
  StoredScenario,
} from '#source/application/stored-records';
import type { CostLine } from '#source/domain/cost-line';
import type { AlertEntry, RecordReading } from '#source/domain/record-reading';
import type { UpcomingStage } from '#source/domain/sale-terms';
import type { Scenario, ScenarioEvaluation } from '#source/domain/scenario';
import type { Judgment } from '#source/domain/verdict';
import { assumedScenario, targetReturnOf } from '#source/application/assumptions';
import { contractLineText, debtLineText } from '#source/application/cost-template';
import { CostGroup, CostLineKind, CostTiming } from '#source/domain/cost-line';
import { buyerDebtInCents } from '#source/domain/debt';
import { EvidenceClass } from '#source/domain/evidence';
import { hasBlockingAlert, recordAlerts, SaleObject } from '#source/domain/record-reading';
import { Occupancy, upcomingStages } from '#source/domain/sale-terms';
import { evaluateScenario } from '#source/domain/scenario';
import {
  judgeLot,
  judgmentSchema,
  quickJudgment,
  Verdict,
  withMaximumBid,
  withRisk,
} from '#source/domain/verdict';

export enum AnalysisDepth {
  FULL = 'full',
  SUMMARY = 'summary',
}

export function judgeRecords(
  opportunity: Opportunity,
  records: JudgingRecords,
  requestedBidInCents: number | null,
  depth: AnalysisDepth,
): LotJudgment {
  const { lot } = opportunity;
  const priced = pricedRecords(opportunity, records);
  const { debtLine, scenario, stored } = priced;
  const target = targetReturnOf(records.assumptions);
  const bidInCents = requestedBidInCents ?? priced.bidInCents;
  const stages = upcomingStages(records.saleTerms?.terms.stages ?? [], records.now);
  const plainStages = judgedStages(scenario, stages, target, depth);
  const headline = headlineStage(plainStages);
  const plainJudgment =
    headline?.judgment ??
    judgmentAt(scenario, lot.priceInCents ?? stored.plannedBidInCents, target, depth);
  const alerts = recordAlerts(opportunity.recordReading, {
    appraisalValueInCents: lot.appraisalValueInCents,
    bidInCents: plainJudgment.bidInCents,
    now: records.now,
    saleType: lot.saleType,
  });
  const isRisky = hasBlockingAlert(alerts);
  const stageJudgments: StageJudgment[] = [];
  for (const stage of plainStages) {
    stageJudgments.push(Object.assign(stage, { judgment: withRisk(stage.judgment, isRisky) }));
  }
  const [upcomingStage = null] = stages;
  return {
    bidInCents,
    debtLine,
    evaluation: evaluateScenario(scenario, bidInCents),
    judgment: withRisk(plainJudgment, isRisky),
    recordAlerts: alerts,
    scenario,
    stageJudgments,
    stageWait: stageWaitOf(stageJudgments, headline),
    stored,
    upcomingStage,
  };
}

export function pricedRecords(
  opportunity: Opportunity,
  records: Omit<JudgingRecords, 'now'>,
): PricedRecords {
  const { lot, recordReading } = opportunity;
  const stored = assumedScenario(
    records.stored,
    lot,
    records.assumptions,
    records.saleTerms?.terms.occupancy ?? Occupancy.UNKNOWN,
  );
  const debtLine = buyerDebtLine(records.debts);
  return {
    bidInCents: stored.plannedBidInCents ?? lot.priceInCents ?? 0,
    debtLine,
    scenario: toScenario(stored, [debtLine, contractBalanceLine(recordReading)]),
    stored,
  };
}

function toScenario(stored: StoredScenario, extraLines: ReadonlyArray<CostLine | null>): Scenario {
  const isPriceKnown = stored.salePriceEvidence.evidenceClass !== EvidenceClass.MISSING;
  const costLines: CostLine[] = [...stored.costLines];
  for (const line of extraLines) {
    if (line == null) {
      continue;
    }
    costLines.push(line);
  }
  return {
    costLines,
    monthsToSale: stored.monthsToSale,
    salePriceInCents: isPriceKnown ? stored.salePriceInCents : null,
    targetProfitInCents: stored.targetProfitInCents,
  };
}

function buyerDebtLine(debts: ReadonlyArray<StoredDebt>): CostLine | null {
  const amountInCents = buyerDebtInCents(debts.map((entry) => entry.debt));
  if (amountInCents === 0) {
    return null;
  }
  return {
    amountInCents,
    evidence: { evidenceClass: EvidenceClass.HYPOTHESIS, source: debtLineText().source },
    group: CostGroup.REGULARIZATION,
    isItemized: false,
    kind: CostLineKind.FIXED,
    label: debtLineText().label,
    rateInBasisPoints: null,
    timing: CostTiming.BEFORE_SALE,
  };
}

function contractBalanceLine(reading: RecordReading): CostLine | null {
  const amountInCents = reading.contractBalanceInCents;
  if (reading.saleObject !== SaleObject.RIGHTS || amountInCents == null || amountInCents === 0) {
    return null;
  }
  const { label, source } = contractLineText();
  return {
    amountInCents,
    evidence: {
      evidenceClass: EvidenceClass.REPORTED,
      source: reading.source.length > 0 ? reading.source : source,
    },
    group: CostGroup.ACQUISITION,
    isItemized: false,
    kind: CostLineKind.FIXED,
    label,
    rateInBasisPoints: null,
    timing: CostTiming.BEFORE_SALE,
  };
}

function judgmentAt(
  scenario: Scenario,
  bidInCents: number | null,
  target: number | null,
  depth: AnalysisDepth,
): Judgment {
  switch (depth) {
    case AnalysisDepth.FULL:
      return judgeLot(scenario, bidInCents, target);
    case AnalysisDepth.SUMMARY: {
      const quick = quickJudgment(scenario, bidInCents, target);
      return quick.pessimisticProfitInCents == null ? quick : withMaximumBid(scenario, quick);
    }
  }
}

function judgedStages(
  scenario: Scenario,
  stages: ReadonlyArray<UpcomingStage>,
  target: number | null,
  depth: AnalysisDepth,
): ReadonlyArray<StageJudgment> {
  const judged: StageJudgment[] = [];
  for (const stage of stages) {
    if (stage.minimumPriceInCents == null) {
      continue;
    }
    judged.push({
      judgment: judgmentAt(scenario, stage.minimumPriceInCents, target, depth),
      stageNumber: stage.stageNumber,
      startsAt: stage.startsAt,
      startsOn: stage.startsOn,
    });
  }
  return judged;
}

function headlineStage(stageJudgments: ReadonlyArray<StageJudgment>): StageJudgment | null {
  let cheapest: StageJudgment | null = null;
  for (const stage of stageJudgments) {
    if (
      cheapest != null &&
      (stage.judgment.bidInCents ?? 0) >= (cheapest.judgment.bidInCents ?? 0)
    ) {
      continue;
    }
    cheapest = stage;
  }
  return cheapest;
}

function stageWaitOf(
  stageJudgments: ReadonlyArray<StageJudgment>,
  headline: StageJudgment | null,
): StageWait | null {
  const [next] = stageJudgments;
  if (next == null || headline == null || headline === next) {
    return null;
  }
  if (
    headline.judgment.verdict !== Verdict.WORTHWHILE ||
    next.judgment.verdict === Verdict.WORTHWHILE
  ) {
    return null;
  }
  const maximum = headline.judgment.maximumBidInCents;
  const nextBid = next.judgment.bidInCents;
  return {
    gapInCents: maximum == null || nextBid == null ? null : nextBid - maximum,
    nextStageNumber: next.stageNumber,
    worthwhileStageNumber: headline.stageNumber,
    worthwhileStartsAt: headline.startsAt,
    worthwhileStartsOn: headline.startsOn,
  };
}

export const stageJudgmentSchema = object({
  judgment: judgmentSchema,
  stageNumber: number(),
  startsAt: nullable(string()),
  startsOn: string(),
});
export const stageWaitSchema = object({
  gapInCents: nullable(number()),
  nextStageNumber: number(),
  worthwhileStageNumber: number(),
  worthwhileStartsAt: nullable(string()),
  worthwhileStartsOn: string(),
});

export type JudgingRecords = {
  assumptions: GroupAssumptions;
  debts: ReadonlyArray<StoredDebt>;
  now: string;
  saleTerms: CheckedSaleTerms | null;
  stored: StoredScenario;
};

export type LotJudgment = {
  bidInCents: number;
  debtLine: CostLine | null;
  evaluation: ScenarioEvaluation;
  judgment: Judgment;
  recordAlerts: ReadonlyArray<AlertEntry>;
  scenario: Scenario;
  stageJudgments: ReadonlyArray<StageJudgment>;
  stageWait: StageWait | null;
  stored: StoredScenario;
  upcomingStage: UpcomingStage | null;
};

export type PricedRecords = {
  bidInCents: number;
  debtLine: CostLine | null;
  scenario: Scenario;
  stored: StoredScenario;
};

type StageJudgment = InferOutput<typeof stageJudgmentSchema>;

type StageWait = InferOutput<typeof stageWaitSchema>;
