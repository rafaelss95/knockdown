import type {
  DealMember,
  Opportunity,
  Ports,
  StoredReview,
  StoredScenario,
} from "#source/application/ports.ts";
import type { BreakEvenPoints } from "#source/domain/ceiling.ts";
import type { ChecklistAnswer } from "#source/domain/diligence.ts";
import type { GroupPlan, GroupProblem, Member } from "#source/domain/group.ts";
import type { ReviewSubject } from "#source/domain/review.ts";
import type { Scenario, ScenarioEvaluation } from "#source/domain/scenario.ts";
import type { SensitivityRow } from "#source/domain/sensitivity.ts";
import type { Task } from "#source/domain/tasks.ts";
import { breakEvenPoints, returnCeiling } from "#source/domain/ceiling.ts";
import { CostGroup, CostLineKind, CostTiming } from "#source/domain/cost-line.ts";
import { concernsOf } from "#source/domain/diligence.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import { groupPlan, groupProblems } from "#source/domain/group.ts";
import { neededReviews, professionsToAsk, uncoveredSubjects } from "#source/domain/review.ts";
import { evaluateScenario, missingInputs } from "#source/domain/scenario.ts";
import { monthsSensitivity, salePriceSensitivity } from "#source/domain/sensitivity.ts";
import { derivedTasks } from "#source/domain/tasks.ts";

const missingEvidence = { evidenceClass: EvidenceClass.MISSING, source: "" };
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

function toScenario(stored: StoredScenario): Scenario {
  const isPriceKnown = stored.salePriceEvidence.evidenceClass !== EvidenceClass.MISSING;
  return {
    costLines: stored.costLines,
    monthsToSale: stored.monthsToSale,
    plannedBidInCents: stored.plannedBidInCents,
    salePriceInCents: isPriceKnown ? stored.salePriceInCents : null,
    targetProfitInCents: stored.targetProfitInCents,
  };
}

function toMembers(members: readonly DealMember[]): Member[] {
  return members.map((member) => ({
    maximumContributionInCents: member.maximumContributionInCents,
    role: member.role,
    typedShareInBasisPoints: member.typedShareInBasisPoints,
  }));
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
  const stored = await storedScenario(ports, opportunity, actorId);
  const members = await ports.deals.members(opportunity.id);
  const answers = await ports.checklists.answers(opportunity.id);
  const reviews = await ports.reviews.forOpportunity(opportunity.id);
  return analyze({ answers, members, opportunity, reviews, stored }, requestedBidInCents);
}

function analyze(inputs: AnalysisInputs, requestedBidInCents: number | null): LotAnalysis {
  const { answers, members, opportunity, reviews, stored } = inputs;
  const scenario = toScenario(stored);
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
    evaluation: evaluateScenario(scenario, bidInCents),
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
      concerns: concernsOf(answers),
      groupProblems: problems,
      hasNoticeLink: opportunity.noticeLink.length > 0,
      hasPropertyRecordLink: opportunity.propertyRecordLink.length > 0,
      missingInputs: missingInputs(scenario),
      needsPurchaseStructure: members.length > 1 && opportunity.purchaseStructure == null,
      professionsToAsk: professionsToAsk(uncovered),
    }),
    uncoveredReviews: uncovered,
  };
}

type TemplateLine = {
  group: CostGroup;
  kind: CostLineKind;
  label: string;
  timing: CostTiming;
};

type AnalysisInputs = {
  answers: readonly ChecklistAnswer[];
  members: readonly DealMember[];
  opportunity: Opportunity;
  reviews: readonly StoredReview[];
  stored: StoredScenario;
};

export type LotAnalysis = {
  bidInCents: number;
  breakEven: BreakEvenPoints | null;
  ceilingInCents: number | null;
  checklistAnswers: readonly ChecklistAnswer[];
  evaluation: ScenarioEvaluation;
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
