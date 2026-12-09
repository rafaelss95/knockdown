import type {
  CheckedSaleTerms,
  DealMember,
  LotVersion,
  Opportunity,
  Ports,
  StoredDebt,
  StoredReview,
  StoredScenario,
} from "#source/application/ports.ts";
import type { BreakEvenPoints } from "#source/domain/ceiling.ts";
import type { CostLine } from "#source/domain/cost-line.ts";
import type { ChecklistAnswer } from "#source/domain/diligence.ts";
import type { GroupPlan, GroupProblem, Member } from "#source/domain/group.ts";
import type { FieldVersion, FieldView } from "#source/domain/lot-evidence.ts";
import type { ReviewSubject } from "#source/domain/review.ts";
import type { Scenario, ScenarioEvaluation } from "#source/domain/scenario.ts";
import type { SensitivityRow } from "#source/domain/sensitivity.ts";
import type { Task } from "#source/domain/tasks.ts";
import { calendarDateOf } from "#source/domain/calendar.ts";
import { breakEvenPoints, returnCeiling } from "#source/domain/ceiling.ts";
import { CostGroup, CostLineKind, CostTiming } from "#source/domain/cost-line.ts";
import { buyerDebtInCents, hasPropertyTaxDebt } from "#source/domain/debt.ts";
import {
  applicableAnswers,
  ChecklistItem,
  ChecklistStatus,
  concernsOf,
} from "#source/domain/diligence.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import { groupPlan, groupProblems, MemberRole } from "#source/domain/group.ts";
import { conflictingFields, fieldViews } from "#source/domain/lot-evidence.ts";
import { neededReviews, professionsToAsk, uncoveredSubjects } from "#source/domain/review.ts";
import { needsFreshCheck } from "#source/domain/sale-terms.ts";
import { evaluateScenario, missingInputs } from "#source/domain/scenario.ts";
import { monthsSensitivity, salePriceSensitivity } from "#source/domain/sensitivity.ts";
import { derivedTasks } from "#source/domain/tasks.ts";

const missingEvidence = { evidenceClass: EvidenceClass.MISSING, source: "" };
const DEBT_LINE_LABEL = "Debts the buyer pays";
const DEBT_LINE_SOURCE = "Recorded debt lines";
const templateLines: readonly TemplateLine[] = [
  {
    group: CostGroup.ACQUISITION,
    kind: CostLineKind.PERCENTAGE_OF_BID,
    label: "Auctioneer commission",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.ACQUISITION,
    kind: CostLineKind.PERCENTAGE_OF_BID,
    label: "Property transfer tax",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.ACQUISITION,
    kind: CostLineKind.FIXED,
    label: "Deed and registry",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.RENOVATION,
    kind: CostLineKind.FIXED,
    label: "Renovation",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.CARRYING,
    kind: CostLineKind.MONTHLY,
    label: "Condominium fee",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.CARRYING,
    kind: CostLineKind.MONTHLY,
    label: "Municipal property tax",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.EXIT,
    kind: CostLineKind.PERCENTAGE_OF_SALE,
    label: "Brokerage",
    timing: CostTiming.AT_SALE,
  },
  {
    group: CostGroup.TAX,
    kind: CostLineKind.INCOME_TAX,
    label: "Income tax on the gain",
    timing: CostTiming.AT_SALE,
  },
];

function defaultScenario(opportunity: Opportunity, identifiers: () => string): StoredScenario {
  return {
    costLines: templateLines.map((line) => ({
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

function toScenario(stored: StoredScenario, debtLine: CostLine | null): Scenario {
  const isPriceKnown = stored.salePriceEvidence.evidenceClass !== EvidenceClass.MISSING;
  return {
    costLines: debtLine == null ? stored.costLines : [...stored.costLines, debtLine],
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
    evidence: { evidenceClass: EvidenceClass.HYPOTHESIS, source: DEBT_LINE_SOURCE },
    group: CostGroup.REGULARIZATION,
    isItemized: false,
    kind: CostLineKind.FIXED,
    label: DEBT_LINE_LABEL,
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
        answer.status !== ChecklistStatus.OPEN,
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
  const stored = await storedScenario(ports, opportunity, null);
  const debts = await ports.debts.forOpportunity(opportunity.id);
  return {
    bidInCents: stored.plannedBidInCents ?? opportunity.lot.priceInCents ?? 0,
    scenario: toScenario(stored, buyerDebtLine(debts)),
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
    await ports.scenarios.save(opportunity.id, created, actorId, ports.clock());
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
    debts: await ports.debts.forOpportunity(opportunity.id),
    fieldRecords: await ports.lotFields.forOpportunity(opportunity.id),
    members: await ports.deals.members(opportunity.id),
    reviews: await ports.reviews.forOpportunity(opportunity.id),
    saleTerms: await ports.saleTerms.checked(opportunity.id),
    stored: await storedScenario(ports, opportunity, actorId),
    today: calendarDateOf(ports.clock()),
    versions: await ports.opportunities.versions(opportunity.id),
  };
  return analyzeRecords(opportunity, records, requestedBidInCents);
}

export async function groupRecords(ports: Ports, groupId: string): Promise<GroupRecords> {
  const answers = await ports.checklists.answersForGroup(groupId);
  const debts = await ports.debts.forGroup(groupId);
  const fieldRecords = await ports.lotFields.forGroup(groupId);
  const members = await ports.deals.membersForGroup(groupId);
  const reviews = await ports.reviews.forGroup(groupId);
  const saleTerms = await ports.saleTerms.checkedForGroup(groupId);
  const scenarios = await ports.scenarios.forGroup(groupId);
  const versions = await ports.opportunities.versionsForGroup(groupId);
  const today = calendarDateOf(ports.clock());
  return {
    recordsOf: (opportunity) => ({
      answers: answers.get(opportunity.id) ?? [],
      debts: debts.get(opportunity.id) ?? [],
      fieldRecords: fieldRecords.get(opportunity.id) ?? [],
      members: members.get(opportunity.id) ?? [],
      reviews: reviews.get(opportunity.id) ?? [],
      saleTerms: saleTerms.get(opportunity.id) ?? null,
      stored: scenarios.get(opportunity.id) ?? defaultScenario(opportunity, ports.identifiers),
      today,
      versions: versions.get(opportunity.id) ?? [],
    }),
  };
}

export function analyzeRecords(
  opportunity: Opportunity,
  records: OpportunityRecords,
  requestedBidInCents: number | null,
): LotAnalysis {
  const { answers, debts, members, reviews, saleTerms, stored } = records;
  const fields = fieldViews(records.versions, records.fieldRecords);
  const needsSaleTermsCheck =
    saleTerms != null &&
    needsFreshCheck(saleTerms.terms, calendarDateOf(saleTerms.checkedAt), records.today);
  return analyze(
    { answers, debts, fields, members, needsSaleTermsCheck, opportunity, reviews, stored },
    requestedBidInCents,
  );
}

function analyze(inputs: AnalysisInputs, requestedBidInCents: number | null): LotAnalysis {
  const { debts, fields, members, opportunity, reviews, stored } = inputs;
  const answers = applicableAnswers(inputs.answers, opportunity.lot.saleType);
  const debtLine = buyerDebtLine(debts);
  const scenario = toScenario(stored, debtLine);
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
  return {
    bidInCents,
    breakEven: breakEvenPoints(scenario, bidInCents),
    ceilingInCents: hasDeal ? (plan?.groupBidCeilingInCents ?? null) : returnLimit,
    checklistAnswers: answers,
    debtLine,
    debts,
    evaluation: evaluateScenario(scenario, bidInCents),
    fields,
    groupPlan: plan,
    groupProblems: problems,
    members,
    monthsRows: monthsSensitivity(scenario, bidInCents),
    neededReviews: needed,
    returnCeilingInCents: returnLimit,
    reviews,
    salePriceRows: salePriceSensitivity(scenario, bidInCents),
    scenario: stored,
    tasks: derivedTasks({
      bidderId: members.find((member) => member.role === MemberRole.BIDDER)?.personId ?? null,
      concerns: concernsOf(answers),
      conflictingFields: conflictingFields(fields),
      groupProblems: problems,
      hasNoticeLink: opportunity.noticeLink.length > 0,
      hasPropertyRecordLink: opportunity.propertyRecordLink.length > 0,
      hasSourceLink: opportunity.lot.link.length > 0,
      lotOwnerId: opportunity.createdBy,
      missingInputs: missingInputs(scenario),
      needsPropertyTaxCheck: !isPropertyTaxChecked(debts, answers),
      needsPurchaseStructure: members.length > 1 && opportunity.purchaseStructure == null,
      needsSaleTermsCheck: inputs.needsSaleTermsCheck,
      professionsToAsk: professionsToAsk(uncovered),
    }),
    uncoveredReviews: uncovered,
  };
}

type AnalysisInputs = {
  answers: readonly ChecklistAnswer[];
  debts: readonly StoredDebt[];
  fields: readonly FieldView[];
  members: readonly DealMember[];
  needsSaleTermsCheck: boolean;
  opportunity: Opportunity;
  reviews: readonly StoredReview[];
  stored: StoredScenario;
};

type GroupRecords = {
  recordsOf: (opportunity: Opportunity) => OpportunityRecords;
};

export type LotAnalysis = {
  bidInCents: number;
  breakEven: BreakEvenPoints | null;
  ceilingInCents: number | null;
  checklistAnswers: readonly ChecklistAnswer[];
  debtLine: CostLine | null;
  debts: readonly StoredDebt[];
  evaluation: ScenarioEvaluation;
  fields: readonly FieldView[];
  groupPlan: GroupPlan | null;
  groupProblems: readonly GroupProblem[];
  members: readonly DealMember[];
  monthsRows: readonly SensitivityRow[];
  neededReviews: readonly ReviewSubject[];
  returnCeilingInCents: number | null;
  reviews: readonly StoredReview[];
  salePriceRows: readonly SensitivityRow[];
  scenario: StoredScenario;
  tasks: readonly Task[];
  uncoveredReviews: readonly ReviewSubject[];
};

type OpportunityRecords = {
  answers: readonly ChecklistAnswer[];
  debts: readonly StoredDebt[];
  fieldRecords: readonly FieldVersion[];
  members: readonly DealMember[];
  reviews: readonly StoredReview[];
  saleTerms: CheckedSaleTerms | null;
  stored: StoredScenario;
  today: string;
  versions: readonly LotVersion[];
};

type PricedScenario = {
  bidInCents: number;
  scenario: Scenario;
};

type TemplateLine = {
  group: CostGroup;
  kind: CostLineKind;
  label: string;
  timing: CostTiming;
};
