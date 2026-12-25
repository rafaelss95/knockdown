import type { InferOutput } from 'valibot';
import { array, boolean, enum_, nullable, number, object, pipe, readonly, union } from 'valibot';
import type { LotRecords } from '#source/application/lot-records';
import type { Opportunity, Ports } from '#source/application/ports';
import type { NeighborhoodBenchmarks } from '#source/domain/neighborhood';
import type { Scenario } from '#source/domain/scenario';
import { assumedScenario, usesDefaultTarget } from '#source/application/assumptions';
import {
  AnalysisDepth,
  buyerDebtLine,
  contractBalanceLine,
  judgeRecords,
  stageJudgmentSchema,
  stageWaitSchema,
  toScenario,
} from '#source/application/lot-judgment';
import { groupAssumptions, lotRecords, storedScenario } from '#source/application/lot-records';
import { domainMembers, openWork } from '#source/application/open-work';
import {
  dealMemberSchema,
  storedDebtSchema,
  storedReviewSchema,
  storedScenarioSchema,
} from '#source/application/ports';
import { breakEvenPoints, breakEvenPointsSchema, returnCeiling } from '#source/domain/ceiling';
import { costLineSchema } from '#source/domain/cost-line';
import {
  checklist,
  checklistAnswerSchema,
  checklistEntrySchema,
  ChecklistItem,
} from '#source/domain/diligence';
import { groupPlan, groupPlanSchema, GroupProblem, typedShareGap } from '#source/domain/group';
import { fieldViews, fieldViewSchema } from '#source/domain/lot-evidence';
import {
  compareWithNeighborhood,
  isWellAboveNeighborhood,
  neighborhoodBenchmarks,
  neighborhoodComparisonSchema,
} from '#source/domain/neighborhood';
import { alertEntrySchema, recordRiskLevel, RiskLevel } from '#source/domain/record-reading';
import {
  DealAssumption,
  professionFor,
  reviewOptionSchema,
  reviewSubjects,
} from '#source/domain/review';
import { Occupancy, upcomingStageSchema } from '#source/domain/sale-terms';
import { scenarioEvaluationSchema } from '#source/domain/scenario';
import { annualizedReturn, caseRowSchema, scenarioCases } from '#source/domain/scenario-cases';
import {
  monthsSensitivity,
  salePriceSensitivity,
  sensitivityRowSchema,
} from '#source/domain/sensitivity';
import { analyzedTaskSchema } from '#source/domain/tasks';
import { judgmentSchema } from '#source/domain/verdict';

export async function opportunityScenario(
  ports: Ports,
  opportunity: Opportunity,
): Promise<PricedScenario> {
  const [assumptions, debts, saleTerms, typed] = await Promise.all([
    groupAssumptions(ports, opportunity.groupId),
    ports.debts.forOpportunity(opportunity.id),
    ports.saleTerms.checked(opportunity.id),
    storedScenario(ports, opportunity, null),
  ]);
  const stored = assumedScenario(
    typed,
    opportunity.lot,
    assumptions,
    saleTerms?.terms.occupancy ?? Occupancy.UNKNOWN,
  );
  return {
    bidInCents: stored.plannedBidInCents ?? opportunity.lot.priceInCents ?? 0,
    scenario: toScenario(stored, [
      buyerDebtLine(debts),
      contractBalanceLine(opportunity.recordReading),
    ]),
  };
}

export async function analyzeOpportunity(
  ports: Ports,
  opportunity: Opportunity,
  actorId: string | null,
  requestedBidInCents: number | null,
): Promise<LotAnalysis> {
  const [pricedLots, records] = await Promise.all([
    ports.opportunities.pricedLots(opportunity.groupId),
    lotRecords(ports, opportunity, actorId),
  ]);
  return analyzeRecords(
    opportunity,
    records,
    neighborhoodBenchmarks(pricedLots),
    requestedBidInCents,
  );
}

function analyzeRecords(
  opportunity: Opportunity,
  records: LotRecords,
  benchmarks: NeighborhoodBenchmarks,
  requestedBidInCents: number | null,
): LotAnalysis {
  const { debts, members } = records;
  const judged = judgeRecords(opportunity, records, requestedBidInCents, AnalysisDepth.FULL);
  const { bidInCents, evaluation, scenario } = judged;
  const fields = fieldViews(records.versions, records.fieldRecords);
  const work = openWork(opportunity, records, judged, fields);
  const comparison = compareWithNeighborhood(opportunity.lot, benchmarks);
  const planMembers = domainMembers(members);
  const hasDeal = members.length > 0;
  const plan = hasDeal ? groupPlan(scenario, bidInCents, planMembers, opportunity.shareMode) : null;
  const returnLimit = returnCeiling(scenario);
  return {
    annualizedReturnInBasisPoints: annualizedReturn(
      evaluation.result?.returnOnTotalCostInBasisPoints ?? null,
      scenario.monthsToSale,
    ),
    bidInCents,
    breakEven: breakEvenPoints(scenario, bidInCents),
    ceilingInCents: hasDeal ? (plan?.groupBidCeilingInCents ?? null) : returnLimit,
    checklist: opportunity.lot.saleType == null ? [] : checklist(opportunity.lot.saleType),
    checklistAnswers: work.answers,
    debtLine: judged.debtLine,
    debts,
    evaluation,
    fields,
    groupPlan: plan,
    groupProblems: work.groupProblems,
    isWellAboveNeighborhood: comparison != null && isWellAboveNeighborhood(comparison),
    judgment: judged.judgment,
    members,
    monthsRows: monthsSensitivity(scenario, bidInCents),
    neededReviews: work.neededReviews,
    neighborhoodComparison: comparison,
    recordAlerts: judged.recordAlerts,
    recordRiskLevel: recordRiskLevel(judged.recordAlerts),
    returnCeilingInCents: returnLimit,
    reviewOptions: reviewSubjects(opportunity.lot.saleType).map((subject) => ({
      profession: professionFor(subject),
      subject,
    })),
    reviews: records.reviews,
    salePriceRows: salePriceSensitivity(scenario, bidInCents),
    scenario: judged.stored,
    scenarioCases: scenarioCases(scenario, bidInCents),
    stageJudgments: judged.stageJudgments,
    stageWait: judged.stageWait,
    tasks: work.tasks,
    typedShareGapInBasisPoints: typedShareGap(planMembers),
    uncoveredReviews: work.uncoveredReviews,
    upcomingStage: judged.upcomingStage,
    usesDefaultTarget: usesDefaultTarget(records.assumptions),
  };
}

export const lotAnalysisSchema = object({
  annualizedReturnInBasisPoints: nullable(number()),
  bidInCents: number(),
  breakEven: nullable(breakEvenPointsSchema),
  ceilingInCents: nullable(number()),
  checklist: pipe(array(checklistEntrySchema), readonly()),
  checklistAnswers: pipe(array(checklistAnswerSchema), readonly()),
  debtLine: nullable(costLineSchema),
  debts: pipe(array(storedDebtSchema), readonly()),
  evaluation: scenarioEvaluationSchema,
  fields: pipe(array(fieldViewSchema), readonly()),
  groupPlan: nullable(groupPlanSchema),
  groupProblems: pipe(array(enum_(GroupProblem)), readonly()),
  isWellAboveNeighborhood: boolean(),
  judgment: judgmentSchema,
  members: pipe(array(dealMemberSchema), readonly()),
  monthsRows: pipe(array(sensitivityRowSchema), readonly()),
  neededReviews: pipe(array(union([enum_(ChecklistItem), enum_(DealAssumption)])), readonly()),
  neighborhoodComparison: nullable(neighborhoodComparisonSchema),
  recordAlerts: pipe(array(alertEntrySchema), readonly()),
  recordRiskLevel: enum_(RiskLevel),
  returnCeilingInCents: nullable(number()),
  reviewOptions: pipe(array(reviewOptionSchema), readonly()),
  reviews: pipe(array(storedReviewSchema), readonly()),
  salePriceRows: pipe(array(sensitivityRowSchema), readonly()),
  scenario: storedScenarioSchema,
  scenarioCases: pipe(array(caseRowSchema), readonly()),
  stageJudgments: pipe(array(stageJudgmentSchema), readonly()),
  stageWait: nullable(stageWaitSchema),
  tasks: pipe(array(analyzedTaskSchema), readonly()),
  typedShareGapInBasisPoints: number(),
  uncoveredReviews: pipe(array(union([enum_(ChecklistItem), enum_(DealAssumption)])), readonly()),
  upcomingStage: nullable(upcomingStageSchema),
  usesDefaultTarget: boolean(),
});

type PricedScenario = { bidInCents: number; scenario: Scenario };

export type LotAnalysis = InferOutput<typeof lotAnalysisSchema>;
