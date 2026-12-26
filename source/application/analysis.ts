import type { InferOutput } from 'valibot';
import { boolean, enum_, nullable, number, object, union } from 'valibot';
import type { PricedRecords, LotJudgment } from '#source/application/lot-judgment';
import type { LotRecords } from '#source/application/lot-records';
import type { Ports } from '#source/application/ports';
import type { Opportunity, DealMember } from '#source/application/stored-records';
import type { BreakEvenPoints } from '#source/domain/ceiling';
import type { ShareMode, GroupPlan } from '#source/domain/group';
import type { NeighborhoodBenchmarks } from '#source/domain/neighborhood';
import type { CaseRow } from '#source/domain/scenario-cases';
import type { SensitivityRow } from '#source/domain/sensitivity';
import { usesDefaultTarget } from '#source/application/assumptions';
import {
  AnalysisDepth,
  judgeRecords,
  pricedRecords,
  stageJudgmentSchema,
  stageWaitSchema,
} from '#source/application/lot-judgment';
import { groupAssumptions, lotRecords, storedScenario } from '#source/application/lot-records';
import { domainMembers, openWork } from '#source/application/open-work';
import {
  dealMemberSchema,
  storedDebtSchema,
  storedReviewSchema,
  storedScenarioSchema,
} from '#source/application/stored-records';
import { breakEvenPoints, breakEvenPointsSchema, returnCeiling } from '#source/domain/ceiling';
import { costLineSchema } from '#source/domain/cost-line';
import {
  checklist,
  checklistAnswerSchema,
  checklistEntrySchema,
  ChecklistItem,
} from '#source/domain/diligence';
import { groupPlan, groupPlanSchema, GroupProblem, typedShareGap } from '#source/domain/group';
import { listSchema } from '#source/domain/list-schema';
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
import { upcomingStageSchema } from '#source/domain/sale-terms';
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
): Promise<PricedRecords> {
  const [assumptions, debts, saleTerms, stored] = await Promise.all([
    groupAssumptions(ports, opportunity.groupId),
    ports.debts.forOpportunity(opportunity.id),
    ports.saleTerms.checked(opportunity.id),
    storedScenario(ports, opportunity, null),
  ]);
  return pricedRecords(opportunity, { assumptions, debts, saleTerms, stored });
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
  const { bidInCents, evaluation } = judged;
  const fields = fieldViews(records.versions, records.fieldRecords);
  const work = openWork(opportunity, records, judged, fields);
  const comparison = compareWithNeighborhood(opportunity.lot, benchmarks);
  return {
    ...sharedNumbers(judged, members, opportunity.shareMode),
    ...scenarioNumbers(judged),
    bidInCents,
    checklist: opportunity.lot.saleType == null ? [] : checklist(opportunity.lot.saleType),
    checklistAnswers: work.answers,
    debtLine: judged.debtLine,
    debts,
    evaluation,
    fields,
    groupProblems: work.groupProblems,
    isWellAboveNeighborhood: comparison != null && isWellAboveNeighborhood(comparison),
    judgment: judged.judgment,
    members,
    neededReviews: work.neededReviews,
    neighborhoodComparison: comparison,
    recordAlerts: judged.recordAlerts,
    recordRiskLevel: recordRiskLevel(judged.recordAlerts),
    reviewOptions: reviewSubjects(opportunity.lot.saleType).map((subject) => ({
      profession: professionFor(subject),
      subject,
    })),
    reviews: records.reviews,
    scenario: judged.stored,
    stageJudgments: judged.stageJudgments,
    stageWait: judged.stageWait,
    tasks: work.tasks,
    uncoveredReviews: work.uncoveredReviews,
    upcomingStage: judged.upcomingStage,
    usesDefaultTarget: usesDefaultTarget(records.assumptions),
  };
}

function sharedNumbers(
  { bidInCents, scenario }: LotJudgment,
  members: ReadonlyArray<DealMember>,
  shareMode: ShareMode,
): SharedNumbers {
  const planMembers = domainMembers(members);
  const hasDeal = members.length > 0;
  const plan = hasDeal ? groupPlan(scenario, bidInCents, planMembers, shareMode) : null;
  const returnLimit = returnCeiling(scenario);
  return {
    ceilingInCents: hasDeal ? (plan?.groupBidCeilingInCents ?? null) : returnLimit,
    groupPlan: plan,
    returnCeilingInCents: returnLimit,
    typedShareGapInBasisPoints: typedShareGap(planMembers),
  };
}

function scenarioNumbers({ bidInCents, evaluation, scenario }: LotJudgment): ScenarioNumbers {
  return {
    annualizedReturnInBasisPoints: annualizedReturn(
      evaluation.result?.returnOnTotalCostInBasisPoints ?? null,
      scenario.monthsToSale,
    ),
    breakEven: breakEvenPoints(scenario, bidInCents),
    monthsRows: monthsSensitivity(scenario, bidInCents),
    salePriceRows: salePriceSensitivity(scenario, bidInCents),
    scenarioCases: scenarioCases(scenario, bidInCents),
  };
}

const reviewSubjectSchema = union([enum_(ChecklistItem), enum_(DealAssumption)]);
export const lotAnalysisSchema = object({
  annualizedReturnInBasisPoints: nullable(number()),
  bidInCents: number(),
  breakEven: nullable(breakEvenPointsSchema),
  ceilingInCents: nullable(number()),
  checklist: listSchema(checklistEntrySchema),
  checklistAnswers: listSchema(checklistAnswerSchema),
  debtLine: nullable(costLineSchema),
  debts: listSchema(storedDebtSchema),
  evaluation: scenarioEvaluationSchema,
  fields: listSchema(fieldViewSchema),
  groupPlan: nullable(groupPlanSchema),
  groupProblems: listSchema(enum_(GroupProblem)),
  isWellAboveNeighborhood: boolean(),
  judgment: judgmentSchema,
  members: listSchema(dealMemberSchema),
  monthsRows: listSchema(sensitivityRowSchema),
  neededReviews: listSchema(reviewSubjectSchema),
  neighborhoodComparison: nullable(neighborhoodComparisonSchema),
  recordAlerts: listSchema(alertEntrySchema),
  recordRiskLevel: enum_(RiskLevel),
  returnCeilingInCents: nullable(number()),
  reviewOptions: listSchema(reviewOptionSchema),
  reviews: listSchema(storedReviewSchema),
  salePriceRows: listSchema(sensitivityRowSchema),
  scenario: storedScenarioSchema,
  scenarioCases: listSchema(caseRowSchema),
  stageJudgments: listSchema(stageJudgmentSchema),
  stageWait: nullable(stageWaitSchema),
  tasks: listSchema(analyzedTaskSchema),
  typedShareGapInBasisPoints: number(),
  uncoveredReviews: listSchema(reviewSubjectSchema),
  upcomingStage: nullable(upcomingStageSchema),
  usesDefaultTarget: boolean(),
});

export type LotAnalysis = InferOutput<typeof lotAnalysisSchema>;

type ScenarioNumbers = {
  annualizedReturnInBasisPoints: number | null;
  breakEven: BreakEvenPoints | null;
  monthsRows: ReadonlyArray<SensitivityRow>;
  salePriceRows: ReadonlyArray<SensitivityRow>;
  scenarioCases: ReadonlyArray<CaseRow>;
};

type SharedNumbers = {
  ceilingInCents: number | null;
  groupPlan: GroupPlan | null;
  returnCeilingInCents: number | null;
  typedShareGapInBasisPoints: number;
};
