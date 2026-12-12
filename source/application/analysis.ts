import type {
  CheckedSaleTerms,
  DealMember,
  GroupAssumptions,
  LotVersion,
  Opportunity,
  Ports,
  StoredDebt,
  StoredReview,
  StoredScenario,
} from '#source/application/ports';
import type { BreakEvenPoints } from '#source/domain/ceiling';
import type { CostLine } from '#source/domain/cost-line';
import type { ChecklistAnswer, ChecklistEntry } from '#source/domain/diligence';
import type { GroupPlan, GroupProblem, Member } from '#source/domain/group';
import type { FieldVersion, FieldView } from '#source/domain/lot-evidence';
import type { NeighborhoodBenchmarks, NeighborhoodComparison } from '#source/domain/neighborhood';
import type { AlertEntry, RecordReading, RiskLevel } from '#source/domain/record-reading';
import type { ReviewOption, ReviewSubject } from '#source/domain/review';
import type { UpcomingStage } from '#source/domain/sale-terms';
import type { Scenario, ScenarioEvaluation } from '#source/domain/scenario';
import type { CaseRow } from '#source/domain/scenario-cases';
import type { SensitivityRow } from '#source/domain/sensitivity';
import type { AnalyzedTask } from '#source/domain/tasks';
import type { Judgment } from '#source/domain/verdict';
import {
  assumedScenario,
  emptyAssumptions,
  targetReturnOf,
  usesDefaultTarget,
  usesGroupAssumptions,
} from '#source/application/assumptions';
import { contractLineText, costTemplate, debtLineText } from '#source/application/cost-template';
import { calendarDateOf } from '#source/domain/calendar';
import { bidLimit, breakEvenPoints, returnCeiling } from '#source/domain/ceiling';
import { CostGroup, CostLineKind, CostTiming } from '#source/domain/cost-line';
import { buyerDebtInCents, hasPropertyTaxDebt } from '#source/domain/debt';
import {
  applicableAnswers,
  checklist,
  ChecklistItem,
  ChecklistAnswerStatus,
  concernsOf,
} from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { groupPlan, groupProblems, MemberRole, typedShareGap } from '#source/domain/group';
import { conflictingFields, fieldViews } from '#source/domain/lot-evidence';
import {
  compareWithNeighborhood,
  isWellAboveNeighborhood,
  neighborhoodBenchmarks,
} from '#source/domain/neighborhood';
import {
  hasBlockingAlert,
  recordAlerts,
  recordRiskLevel,
  SaleObject,
} from '#source/domain/record-reading';
import {
  neededReviews,
  professionFor,
  professionsToAsk,
  reviewSubjects,
  uncoveredSubjects,
} from '#source/domain/review';
import { needsFreshCheck, Occupancy, upcomingStages } from '#source/domain/sale-terms';
import { evaluateScenario, missingInputs } from '#source/domain/scenario';
import { annualizedReturn, scenarioCases } from '#source/domain/scenario-cases';
import { monthsSensitivity, salePriceSensitivity } from '#source/domain/sensitivity';
import { derivedTasks, taskEffects } from '#source/domain/tasks';
import { judgeLot, quickJudgment, Verdict, withRisk } from '#source/domain/verdict';

const missingEvidence = { evidenceClass: EvidenceClass.MISSING, source: '' };

function defaultScenario(opportunity: Opportunity, identifiers: () => string): StoredScenario {
  return {
    costLines: costTemplate().map((line) => ({
      amountInCents: null,
      evidence: missingEvidence,
      group: line.group,
      id: identifiers(),
      isItemized: false,
      kind: line.kind,
      label: line.label,
      rateInBasisPoints: null,
      timing: line.timing,
    })),
    monthsToSale: null,
    plannedBidInCents: opportunity.lot.priceInCents,
    salePriceEvidence: missingEvidence,
    salePriceInCents: null,
    targetProfitInCents: 0,
  };
}

function toScenario(stored: StoredScenario, extraLines: readonly (CostLine | null)[]): Scenario {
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
    plannedBidInCents: stored.plannedBidInCents,
    salePriceInCents: isPriceKnown ? stored.salePriceInCents : null,
    targetProfitInCents: stored.targetProfitInCents,
  };
}

function buyerDebtLine(debts: readonly StoredDebt[]): CostLine | null {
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

export enum AnalysisDepth {
  FULL = 'full',
  SUMMARY = 'summary',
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
  const created = defaultScenario(opportunity, ports.identifiers);
  if (actorId != null) {
    await ports.scenarios.save(opportunity.id, created, { at: ports.clock(), by: actorId });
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
  return opportunities.filter(
    (opportunity) =>
      opportunity.archive == null &&
      usesGroupAssumptions(
        scenarios.get(opportunity.id) ?? defaultScenario(opportunity, ports.identifiers),
        opportunity.lot,
        assumptions,
        saleTerms.get(opportunity.id)?.terms.occupancy ?? Occupancy.UNKNOWN,
      ),
  ).length;
}

export async function groupRecords(ports: Ports, groupId: string): Promise<GroupRecords> {
  const answers = await ports.checklists.answersForGroup(groupId);
  const assumptions = await groupAssumptions(ports, groupId);
  const benchmarks = await groupBenchmarks(ports, groupId);
  const debts = await ports.debts.forGroup(groupId);
  const fieldRecords = await ports.lotFields.forGroup(groupId);
  const members = await ports.deals.membersForGroup(groupId);
  const reviews = await ports.reviews.forGroup(groupId);
  const saleTerms = await ports.saleTerms.checkedForGroup(groupId);
  const scenarios = await ports.scenarios.forGroup(groupId);
  const versions = await ports.opportunities.versionsForGroup(groupId);
  const now = ports.clock();
  return {
    recordsOf: (opportunity) => ({
      answers: answers.get(opportunity.id) ?? [],
      assumptions,
      benchmarks,
      debts: debts.get(opportunity.id) ?? [],
      fieldRecords: fieldRecords.get(opportunity.id) ?? [],
      members: members.get(opportunity.id) ?? [],
      now,
      reviews: reviews.get(opportunity.id) ?? [],
      saleTerms: saleTerms.get(opportunity.id) ?? null,
      stored: scenarios.get(opportunity.id) ?? defaultScenario(opportunity, ports.identifiers),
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
  const stored = assumedScenario(
    records.stored,
    opportunity.lot,
    assumptions,
    saleTerms?.terms.occupancy ?? Occupancy.UNKNOWN,
  );
  const fields = fieldViews(records.versions, records.fieldRecords);
  const needsSaleTermsCheck =
    saleTerms != null &&
    needsFreshCheck(
      saleTerms.terms,
      calendarDateOf(saleTerms.checkedAt),
      calendarDateOf(records.now),
    );
  const stages = saleTerms?.terms.stages ?? [];
  return analyze(
    {
      answers,
      debts,
      depth,
      fields,
      hasAuctionDates: stages.length > 0,
      members,
      needsSaleTermsCheck,
      neighborhoodComparison: compareWithNeighborhood(opportunity.lot, benchmarks),
      now: records.now,
      opportunity,
      reviews,
      stages: upcomingStages(stages, records.now),
      stored,
      targetReturnInBasisPoints: targetReturnOf(assumptions),
      usesDefaultTarget: usesDefaultTarget(assumptions),
    },
    requestedBidInCents,
  );
}

function analyze(inputs: AnalysisInputs, requestedBidInCents: number | null): LotAnalysis {
  const { debts, fields, members, opportunity, reviews, stored } = inputs;
  const answers = applicableAnswers(inputs.answers, opportunity.lot.saleType);
  const debtLine = buyerDebtLine(debts);
  const scenario = toScenario(stored, [debtLine, contractBalanceLine(opportunity.recordReading)]);
  const bidInCents =
    requestedBidInCents ?? stored.plannedBidInCents ?? opportunity.lot.priceInCents ?? 0;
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
  const plainStages = judgedStages(scenario, inputs);
  const headline = headlineStage(plainStages);
  const plainJudgment =
    headline?.judgment ??
    judgmentAt(scenario, opportunity.lot.priceInCents ?? stored.plannedBidInCents, inputs);
  const alerts = recordAlerts(opportunity.recordReading, {
    appraisalValueInCents: opportunity.lot.appraisalValueInCents,
    bidInCents: plainJudgment.bidInCents,
    now: inputs.now,
    saleType: opportunity.lot.saleType,
  });
  const isRisky = hasBlockingAlert(alerts);
  const stageJudgments: StageJudgment[] = [];
  for (const stage of plainStages) {
    stageJudgments.push(Object.assign(stage, { judgment: withRisk(stage.judgment, isRisky) }));
  }
  const isFull = inputs.depth === AnalysisDepth.FULL;
  const evaluation = evaluateScenario(scenario, bidInCents);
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
    debtLine,
    debts,
    evaluation,
    fields,
    groupPlan: plan,
    groupProblems: problems,
    isWellAboveNeighborhood:
      inputs.neighborhoodComparison != null &&
      isWellAboveNeighborhood(inputs.neighborhoodComparison),
    judgment: withRisk(plainJudgment, isRisky),
    members,
    monthsRows: isFull ? monthsSensitivity(scenario, bidInCents) : [],
    neededReviews: needed,
    neighborhoodComparison: inputs.neighborhoodComparison,
    recordAlerts: alerts,
    recordRiskLevel: recordRiskLevel(alerts),
    returnCeilingInCents: returnLimit,
    reviewOptions: reviewSubjects(opportunity.lot.saleType).map((subject) => ({
      profession: professionFor(subject),
      subject,
    })),
    reviews,
    salePriceRows: isFull ? salePriceSensitivity(scenario, bidInCents) : [],
    scenario: stored,
    scenarioCases: isFull ? scenarioCases(scenario, bidInCents) : [],
    stageJudgments,
    stageWait: stageWaitOf(stageJudgments, headline),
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
    upcomingStage: inputs.stages[0] ?? null,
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

function judgmentAt(
  scenario: Scenario,
  bidInCents: number | null,
  inputs: AnalysisInputs,
): Judgment {
  const target = inputs.targetReturnInBasisPoints;
  switch (inputs.depth) {
    case AnalysisDepth.FULL:
      return judgeLot(scenario, bidInCents, target);
    case AnalysisDepth.SUMMARY: {
      const quick = quickJudgment(scenario, bidInCents, target);
      return quick.pessimisticProfitInCents == null
        ? quick
        : judgeLot(scenario, bidInCents, target);
    }
  }
}

function judgedStages(scenario: Scenario, inputs: AnalysisInputs): StageJudgment[] {
  const judged: StageJudgment[] = [];
  for (const stage of inputs.stages) {
    if (stage.minimumPriceInCents == null) {
      continue;
    }
    judged.push({
      judgment: judgmentAt(scenario, stage.minimumPriceInCents, inputs),
      stageNumber: stage.stageNumber,
      startsAt: stage.startsAt,
      startsOn: stage.startsOn,
    });
  }
  return judged;
}

function headlineStage(stageJudgments: readonly StageJudgment[]): StageJudgment | null {
  let cheapest: StageJudgment | null = null;
  for (const stage of stageJudgments) {
    if (
      cheapest == null ||
      (stage.judgment.bidInCents ?? 0) < (cheapest.judgment.bidInCents ?? 0)
    ) {
      cheapest = stage;
    }
  }
  return cheapest;
}

function stageWaitOf(
  stageJudgments: readonly StageJudgment[],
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

type AnalysisInputs = {
  readonly answers: readonly ChecklistAnswer[];
  readonly debts: readonly StoredDebt[];
  readonly depth: AnalysisDepth;
  readonly fields: readonly FieldView[];
  readonly hasAuctionDates: boolean;
  readonly members: readonly DealMember[];
  readonly needsSaleTermsCheck: boolean;
  readonly neighborhoodComparison: NeighborhoodComparison | null;
  readonly now: string;
  readonly opportunity: Opportunity;
  readonly reviews: readonly StoredReview[];
  readonly stages: readonly UpcomingStage[];
  readonly stored: StoredScenario;
  readonly targetReturnInBasisPoints: number | null;
  readonly usesDefaultTarget: boolean;
};

type GroupRecords = { readonly recordsOf: (opportunity: Opportunity) => OpportunityRecords };

export type LotAnalysis = {
  readonly annualizedReturnInBasisPoints: number | null;
  readonly bidInCents: number;
  readonly breakEven: BreakEvenPoints | null;
  readonly ceilingInCents: number | null;
  readonly checklist: readonly ChecklistEntry[];
  readonly checklistAnswers: readonly ChecklistAnswer[];
  readonly debtLine: CostLine | null;
  readonly debts: readonly StoredDebt[];
  readonly evaluation: ScenarioEvaluation;
  readonly fields: readonly FieldView[];
  readonly groupPlan: GroupPlan | null;
  readonly groupProblems: readonly GroupProblem[];
  readonly isWellAboveNeighborhood: boolean;
  readonly judgment: Judgment;
  readonly members: readonly DealMember[];
  readonly monthsRows: readonly SensitivityRow[];
  readonly neededReviews: readonly ReviewSubject[];
  readonly neighborhoodComparison: NeighborhoodComparison | null;
  readonly recordAlerts: readonly AlertEntry[];
  readonly recordRiskLevel: RiskLevel;
  readonly returnCeilingInCents: number | null;
  readonly reviewOptions: readonly ReviewOption[];
  readonly reviews: readonly StoredReview[];
  readonly salePriceRows: readonly SensitivityRow[];
  readonly scenario: StoredScenario;
  readonly scenarioCases: readonly CaseRow[];
  readonly stageJudgments: readonly StageJudgment[];
  readonly stageWait: StageWait | null;
  readonly tasks: readonly AnalyzedTask[];
  readonly typedShareGapInBasisPoints: number;
  readonly uncoveredReviews: readonly ReviewSubject[];
  readonly upcomingStage: UpcomingStage | null;
  readonly usesDefaultTarget: boolean;
};

type OpportunityRecords = {
  readonly answers: readonly ChecklistAnswer[];
  readonly assumptions: GroupAssumptions;
  readonly benchmarks: NeighborhoodBenchmarks;
  readonly debts: readonly StoredDebt[];
  readonly fieldRecords: readonly FieldVersion[];
  readonly members: readonly DealMember[];
  readonly now: string;
  readonly reviews: readonly StoredReview[];
  readonly saleTerms: CheckedSaleTerms | null;
  readonly stored: StoredScenario;
  readonly versions: readonly LotVersion[];
};

type StageJudgment = {
  readonly judgment: Judgment;
  readonly stageNumber: number;
  readonly startsAt: string | null;
  readonly startsOn: string;
};

type StageWait = {
  readonly gapInCents: number | null;
  readonly nextStageNumber: number;
  readonly worthwhileStageNumber: number;
  readonly worthwhileStartsAt: string | null;
  readonly worthwhileStartsOn: string;
};

type PricedScenario = { readonly bidInCents: number; readonly scenario: Scenario };
