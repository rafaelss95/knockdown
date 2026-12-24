import type { InferOutput } from 'valibot';
import { array, boolean, enum_, nullable, number, object, pipe, readonly, union } from 'valibot';
import type { JudgingRecords, LotJudgment } from '#source/application/lot-judgment';
import type {
  DealMember,
  GroupAssumptions,
  LotVersion,
  Opportunity,
  Ports,
  StoredCostLine,
  StoredDebt,
  StoredReview,
  StoredScenario,
} from '#source/application/ports';
import type { BreakEvenPoints } from '#source/domain/ceiling';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { Member } from '#source/domain/group';
import type { FieldVersion, FieldView } from '#source/domain/lot-evidence';
import type { NeighborhoodBenchmarks, NeighborhoodComparison } from '#source/domain/neighborhood';
import type { Scenario } from '#source/domain/scenario';
import {
  assumedScenario,
  emptyAssumptions,
  usesDefaultTarget,
  usesGroupAssumptions,
} from '#source/application/assumptions';
import { costTemplate } from '#source/application/cost-template';
import {
  AnalysisDepth,
  buyerDebtLine,
  contractBalanceLine,
  judgeRecords,
  stageJudgmentSchema,
  stageWaitSchema,
  toScenario,
} from '#source/application/lot-judgment';
import {
  dealMemberSchema,
  storedDebtSchema,
  storedReviewSchema,
  storedScenarioSchema,
} from '#source/application/ports';
import { calendarDateOf } from '#source/domain/calendar';
import {
  bidLimit,
  breakEvenPoints,
  breakEvenPointsSchema,
  returnCeiling,
} from '#source/domain/ceiling';
import { CostLineKind, costLineSchema } from '#source/domain/cost-line';
import { hasPropertyTaxDebt } from '#source/domain/debt';
import {
  applicableAnswers,
  checklist,
  checklistAnswerSchema,
  ChecklistAnswerStatus,
  checklistEntrySchema,
  ChecklistItem,
  concernsOf,
} from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import {
  groupPlan,
  groupPlanSchema,
  GroupProblem,
  groupProblems,
  MemberRole,
  typedShareGap,
} from '#source/domain/group';
import { conflictingFields, fieldViews, fieldViewSchema } from '#source/domain/lot-evidence';
import {
  compareWithNeighborhood,
  isWellAboveNeighborhood,
  neighborhoodBenchmarks,
  neighborhoodComparisonSchema,
} from '#source/domain/neighborhood';
import { alertEntrySchema, recordRiskLevel, RiskLevel } from '#source/domain/record-reading';
import {
  DealAssumption,
  neededReviews,
  professionFor,
  professionsToAsk,
  reviewOptionSchema,
  reviewSubjects,
  uncoveredSubjects,
} from '#source/domain/review';
import { needsFreshCheck, Occupancy, upcomingStageSchema } from '#source/domain/sale-terms';
import { evaluateScenario, missingInputs, scenarioEvaluationSchema } from '#source/domain/scenario';
import { annualizedReturn, caseRowSchema, scenarioCases } from '#source/domain/scenario-cases';
import {
  monthsSensitivity,
  salePriceSensitivity,
  sensitivityRowSchema,
} from '#source/domain/sensitivity';
import { analyzedTaskSchema, derivedTasks, taskEffects } from '#source/domain/tasks';
import { judgmentSchema } from '#source/domain/verdict';

const missingEvidence = { evidenceClass: EvidenceClass.MISSING, source: '' };

function defaultCostLines(identifiers: () => string): StoredCostLine[] {
  return costTemplate().map((line) => ({
    amountInCents: null,
    evidence: missingEvidence,
    group: line.group,
    id: identifiers(),
    isItemized: false,
    kind: line.kind,
    label: line.label,
    rateInBasisPoints: null,
    timing: line.timing,
  }));
}

function defaultScenario(
  opportunity: Opportunity,
  costLines: readonly StoredCostLine[],
): StoredScenario {
  return {
    costLines,
    monthsToSale: null,
    plannedBidInCents: opportunity.lot.priceInCents,
    salePriceEvidence: missingEvidence,
    salePriceInCents: null,
    targetProfitInCents: 0,
  };
}

function isPropertyTaxChecked(
  debts: readonly StoredDebt[],
  answers: readonly ChecklistAnswer[],
): boolean {
  return (
    hasPropertyTaxDebt(debts.map((entry) => entry.debt)) ||
    answers.some(
      (answer) =>
        answer.item === ChecklistItem.MUNICIPAL_PROPERTY_TAX &&
        answer.answerStatus !== ChecklistAnswerStatus.OPEN,
    )
  );
}

function toMembers(members: readonly DealMember[]): Member[] {
  return members.map((member) => ({
    maximumContributionInCents: member.maximumContributionInCents,
    role: member.role,
    typedShareInBasisPoints: member.typedShareInBasisPoints,
  }));
}

export async function opportunityScenario(
  ports: Ports,
  opportunity: Opportunity,
): Promise<PricedScenario> {
  const saleTerms = await ports.saleTerms.checked(opportunity.id);
  const stored = assumedScenario(
    await storedScenario(ports, opportunity, null),
    opportunity.lot,
    await groupAssumptions(ports, opportunity.groupId),
    saleTerms?.terms.occupancy ?? Occupancy.UNKNOWN,
  );
  const debts = await ports.debts.forOpportunity(opportunity.id);
  return {
    bidInCents: stored.plannedBidInCents ?? opportunity.lot.priceInCents ?? 0,
    scenario: toScenario(stored, [
      buyerDebtLine(debts),
      contractBalanceLine(opportunity.recordReading),
    ]),
  };
}

export async function storedScenario(
  ports: Ports,
  opportunity: Opportunity,
  actorId: string | null,
): Promise<StoredScenario> {
  const stored = await ports.scenarios.find(opportunity.id);
  if (stored != null) {
    return stored;
  }
  const created = defaultScenario(opportunity, defaultCostLines(ports.identifiers));
  if (actorId != null) {
    await ports.scenarios.create(opportunity.id, created, { at: ports.clock(), by: actorId });
    return (await ports.scenarios.find(opportunity.id)) ?? created;
  }
  return created;
}

export async function analyzeOpportunity(
  ports: Ports,
  opportunity: Opportunity,
  actorId: string | null,
  requestedBidInCents: number | null,
): Promise<LotAnalysis> {
  const records: OpportunityRecords = {
    answers: await ports.checklists.answers(opportunity.id),
    assumptions: await groupAssumptions(ports, opportunity.groupId),
    benchmarks: await groupBenchmarks(ports, opportunity.groupId),
    debts: await ports.debts.forOpportunity(opportunity.id),
    fieldRecords: await ports.lotFields.forOpportunity(opportunity.id),
    members: await ports.deals.members(opportunity.id),
    now: ports.clock(),
    reviews: await ports.reviews.forOpportunity(opportunity.id),
    saleTerms: await ports.saleTerms.checked(opportunity.id),
    stored: await storedScenario(ports, opportunity, actorId),
    versions: await ports.opportunities.versions(opportunity.id),
  };
  return analyzeRecords(opportunity, records, requestedBidInCents, AnalysisDepth.FULL);
}

async function groupBenchmarks(ports: Ports, groupId: string): Promise<NeighborhoodBenchmarks> {
  const opportunities = await ports.opportunities.forGroup(groupId);
  return neighborhoodBenchmarks(opportunities.map((opportunity) => opportunity.lot));
}

async function groupAssumptions(ports: Ports, groupId: string): Promise<GroupAssumptions> {
  const group = await ports.groups.find(groupId);
  return group?.assumptions ?? emptyAssumptions();
}

export async function assumedLotCount(ports: Ports, groupId: string): Promise<number> {
  const assumptions = await groupAssumptions(ports, groupId);
  const saleTerms = await ports.saleTerms.checkedForGroup(groupId);
  const scenarios = await ports.scenarios.forGroup(groupId);
  const opportunities = await ports.opportunities.forGroup(groupId);
  const costLines = defaultCostLines(ports.identifiers);
  return opportunities.filter(
    (opportunity) =>
      opportunity.archive == null &&
      usesGroupAssumptions(
        scenarios.get(opportunity.id) ?? defaultScenario(opportunity, costLines),
        opportunity.lot,
        assumptions,
        saleTerms.get(opportunity.id)?.terms.occupancy ?? Occupancy.UNKNOWN,
      ),
  ).length;
}

export async function groupJudgingRecords(
  ports: Ports,
  groupId: string,
): Promise<GroupRecords<ListedRecords>> {
  const assumptions = await groupAssumptions(ports, groupId);
  const debts = await ports.debts.forGroup(groupId);
  const fieldRecords = await ports.lotFields.forGroup(groupId);
  const members = await ports.deals.membersForGroup(groupId);
  const saleTerms = await ports.saleTerms.checkedForGroup(groupId);
  const scenarios = await ports.scenarios.forGroup(groupId);
  const costLines = defaultCostLines(ports.identifiers);
  const now = ports.clock();
  return {
    recordsOf: (opportunity) => ({
      assumptions,
      debts: debts.get(opportunity.id) ?? [],
      fieldRecords: fieldRecords.get(opportunity.id) ?? [],
      members: members.get(opportunity.id) ?? [],
      now,
      saleTerms: saleTerms.get(opportunity.id) ?? null,
      stored: scenarios.get(opportunity.id) ?? defaultScenario(opportunity, costLines),
    }),
  };
}

export async function groupRecords(
  ports: Ports,
  groupId: string,
): Promise<GroupRecords<OpportunityRecords>> {
  const judging = await groupJudgingRecords(ports, groupId);
  const answers = await ports.checklists.answersForGroup(groupId);
  const benchmarks = await groupBenchmarks(ports, groupId);
  const reviews = await ports.reviews.forGroup(groupId);
  const versions = await ports.opportunities.versionsForGroup(groupId);
  return {
    recordsOf: (opportunity) => ({
      ...judging.recordsOf(opportunity),
      answers: answers.get(opportunity.id) ?? [],
      benchmarks,
      reviews: reviews.get(opportunity.id) ?? [],
      versions: versions.get(opportunity.id) ?? [],
    }),
  };
}

export function analyzeRecords(
  opportunity: Opportunity,
  records: OpportunityRecords,
  requestedBidInCents: number | null,
  depth: AnalysisDepth,
): LotAnalysis {
  const { answers, assumptions, benchmarks, debts, members, reviews, saleTerms } = records;
  const fields = fieldViews(records.versions, records.fieldRecords);
  const needsSaleTermsCheck =
    saleTerms != null &&
    needsFreshCheck(
      saleTerms.terms,
      calendarDateOf(saleTerms.checkedAt),
      calendarDateOf(records.now),
    );
  return analyze(
    {
      answers,
      debts,
      depth,
      fields,
      hasAuctionDates: (saleTerms?.terms.stages ?? []).length > 0,
      members,
      needsSaleTermsCheck,
      neighborhoodComparison: compareWithNeighborhood(opportunity.lot, benchmarks),
      opportunity,
      reviews,
      usesDefaultTarget: usesDefaultTarget(assumptions),
    },
    judgeRecords(opportunity, records, requestedBidInCents, depth),
  );
}

function analyze(inputs: AnalysisInputs, judged: LotJudgment): LotAnalysis {
  const { debts, fields, members, opportunity, reviews } = inputs;
  const { bidInCents, evaluation, scenario, stored } = judged;
  const answers = applicableAnswers(inputs.answers, opportunity.lot.saleType);
  const domainMembers = toMembers(members);
  const hasDeal = members.length > 0;
  const plan = hasDeal
    ? groupPlan(scenario, bidInCents, domainMembers, opportunity.shareMode)
    : null;
  const problems = hasDeal ? groupProblems(domainMembers, opportunity.shareMode) : [];
  const returnLimit = returnCeiling(scenario);
  const needed = neededReviews({
    hasDebts: debts.length > 0,
    hasGroupStructure: members.length > 1 && opportunity.purchaseStructure != null,
    hasIncomeTaxRate: stored.costLines.some(
      (line) => line.kind === CostLineKind.INCOME_TAX && line.rateInBasisPoints != null,
    ),
    saleType: opportunity.lot.saleType,
  });
  const uncovered = uncoveredSubjects(
    needed,
    reviews.map((entry) => entry.review),
  );
  const isFull = inputs.depth === AnalysisDepth.FULL;
  return {
    annualizedReturnInBasisPoints: annualizedReturn(
      evaluation.result?.returnOnTotalCostInBasisPoints ?? null,
      scenario.monthsToSale,
    ),
    bidInCents,
    breakEven: isFull
      ? breakEvenPoints(scenario, bidInCents)
      : bidLimitOnly(scenario, bidInCents, returnLimit),
    ceilingInCents: hasDeal ? (plan?.groupBidCeilingInCents ?? null) : returnLimit,
    checklist: opportunity.lot.saleType == null ? [] : checklist(opportunity.lot.saleType),
    checklistAnswers: answers,
    debtLine: judged.debtLine,
    debts,
    evaluation,
    fields,
    groupPlan: plan,
    groupProblems: problems,
    isWellAboveNeighborhood:
      inputs.neighborhoodComparison != null &&
      isWellAboveNeighborhood(inputs.neighborhoodComparison),
    judgment: judged.judgment,
    members,
    monthsRows: isFull ? monthsSensitivity(scenario, bidInCents) : [],
    neededReviews: needed,
    neighborhoodComparison: inputs.neighborhoodComparison,
    recordAlerts: judged.recordAlerts,
    recordRiskLevel: recordRiskLevel(judged.recordAlerts),
    returnCeilingInCents: returnLimit,
    reviewOptions: reviewSubjects(opportunity.lot.saleType).map((subject) => ({
      profession: professionFor(subject),
      subject,
    })),
    reviews,
    salePriceRows: isFull ? salePriceSensitivity(scenario, bidInCents) : [],
    scenario: stored,
    scenarioCases: isFull ? scenarioCases(scenario, bidInCents) : [],
    stageJudgments: judged.stageJudgments,
    stageWait: judged.stageWait,
    tasks: derivedTasks({
      bidderId: members.find((member) => member.role === MemberRole.BIDDER)?.personId ?? null,
      concerns: concernsOf(answers),
      conflictingFields: conflictingFields(fields),
      groupProblems: problems,
      hasAuctionDates: inputs.hasAuctionDates,
      hasNoticeLink: opportunity.noticeLink.length > 0,
      hasPropertyRecordLink: opportunity.propertyRecordLink.length > 0,
      hasSourceLink: opportunity.lot.link.length > 0,
      lotOwnerId: opportunity.createdBy,
      missingInputs: missingInputs(scenario),
      needsPropertyTaxCheck: !isPropertyTaxChecked(debts, answers),
      needsPurchaseStructure: members.length > 1 && opportunity.purchaseStructure == null,
      needsSaleTermsCheck: inputs.needsSaleTermsCheck,
      professionsToAsk: professionsToAsk(uncovered),
    }).map((task) => ({
      effects: taskEffects(task),
      isCritical: task.isCritical,
      kind: task.kind,
      subject: task.subject,
      suggestedPersonId: task.suggestedPersonId,
    })),
    typedShareGapInBasisPoints: typedShareGap(domainMembers),
    uncoveredReviews: uncovered,
    upcomingStage: judged.upcomingStage,
    usesDefaultTarget: inputs.usesDefaultTarget,
  };
}

function bidLimitOnly(
  scenario: Scenario,
  bidInCents: number,
  returnLimit: number | null,
): BreakEvenPoints | null {
  if (evaluateScenario(scenario, bidInCents).result == null) {
    return null;
  }
  return {
    bidLimitInCents: scenario.targetProfitInCents === 0 ? returnLimit : bidLimit(scenario),
    costRiseInBasisPoints: null,
    saleDropInBasisPoints: null,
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

type AnalysisInputs = {
  answers: readonly ChecklistAnswer[];
  debts: readonly StoredDebt[];
  depth: AnalysisDepth;
  fields: readonly FieldView[];
  hasAuctionDates: boolean;
  members: readonly DealMember[];
  needsSaleTermsCheck: boolean;
  neighborhoodComparison: NeighborhoodComparison | null;
  opportunity: Opportunity;
  reviews: readonly StoredReview[];
  usesDefaultTarget: boolean;
};

type GroupRecords<Records> = { recordsOf: (opportunity: Opportunity) => Records };

type DiligenceRecords = {
  answers: readonly ChecklistAnswer[];
  benchmarks: NeighborhoodBenchmarks;
  reviews: readonly StoredReview[];
  versions: readonly LotVersion[];
};

type ListedRecords = JudgingRecords & MemberRecords;

type MemberRecords = { fieldRecords: readonly FieldVersion[]; members: readonly DealMember[] };

type OpportunityRecords = DiligenceRecords & ListedRecords;

type PricedScenario = { bidInCents: number; scenario: Scenario };

export type LotAnalysis = InferOutput<typeof lotAnalysisSchema>;
