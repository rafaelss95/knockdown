import type { LotAnalysis } from "#source/application/analysis.ts";
import type {
  Activity,
  Bid,
  LotVersion,
  Opportunity,
  Person,
  Ports,
  SaleTermsVersion,
  StoredCostLine,
} from "#source/application/ports.ts";
import type { DecisionView } from "#source/application/votes.ts";
import type { CostLine } from "#source/domain/cost-line.ts";
import type { Evidence } from "#source/domain/evidence.ts";
import type { FieldView } from "#source/domain/lot-evidence.ts";
import type { AuctionStage, SaleTerms } from "#source/domain/sale-terms.ts";
import { requireOpportunity } from "#source/application/access.ts";
import { analyzeOpportunity, storedScenario } from "#source/application/analysis.ts";
import { memberActivity } from "#source/application/audit.ts";
import { settleOpportunity } from "#source/application/board-automation.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { decisionViews } from "#source/application/votes.ts";
import { BidStatus } from "#source/domain/bid.ts";
import { canItemize } from "#source/domain/cost-line.ts";
import { evidenceProblem } from "#source/domain/evidence.ts";
import { emptySaleTerms, nextStage } from "#source/domain/sale-terms.ts";

const ISO_DATE_LENGTH = 10;

export async function showLot(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  requestedBidInCents: number | null,
): Promise<LotView> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const saleTerms = (await ports.saleTerms.find(opportunity.id)) ?? emptySaleTerms();
  const bids = await ports.bids.forOpportunity(opportunity.id);
  const won = bids.findLast((bid) => bid.status === BidStatus.WON) ?? null;
  const analysis = await analyzeOpportunity(ports, opportunity, actor.id, requestedBidInCents);
  const people = await ports.groups.members(opportunity.groupId);
  return {
    acquisitionYear: won == null ? null : new Date(won.updatedAt).getUTCFullYear(),
    activities: await ports.activities.forOpportunity(opportunity.id),
    analysis,
    bids,
    decisions: await decisionViews(ports, opportunity, people),
    fields: analysis.fields,
    opportunity,
    people,
    saleTerms,
    saleTermsHistory: await ports.saleTerms.history(opportunity.id),
    upcomingStage: nextStage(saleTerms, ports.clock().slice(0, ISO_DATE_LENGTH)),
    versions: await ports.opportunities.versions(opportunity.id),
  };
}

export async function saveScenarioInputs(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  inputs: ScenarioInputs,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const problems = inputProblems(inputs);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  const stored = await storedScenario(ports, opportunity, actor.id);
  const now = ports.clock();
  await ports.scenarios.save(
    opportunity.id,
    { ...stored, ...inputs, costLines: stored.costLines },
    actor.id,
    now,
  );
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.SCENARIO_CHANGED, now, {
      monthsToSale: inputs.monthsToSale,
      plannedBidInCents: inputs.plannedBidInCents,
      salePriceEvidence: inputs.salePriceEvidence.evidenceClass,
      salePriceInCents: inputs.salePriceInCents,
      salePriceSource: inputs.salePriceEvidence.source,
      targetProfitInCents: inputs.targetProfitInCents,
    }),
  );
  return settleOpportunity(ports, opportunity);
}

export async function saveCostLine(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  line: CostLine,
  costLineId: string | null,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const problems = costLineProblems(line);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  const stored = await storedScenario(ports, opportunity, actor.id);
  const saved: StoredCostLine = { ...line, id: costLineId ?? ports.identifiers() };
  const costLines =
    costLineId == null
      ? [...stored.costLines, saved]
      : stored.costLines.map((existing) => (existing.id === costLineId ? saved : existing));
  const now = ports.clock();
  await ports.scenarios.save(opportunity.id, { ...stored, costLines }, actor.id, now);
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.COST_LINE_SAVED, now, costLineEntries(saved)),
  );
  return settleOpportunity(ports, opportunity);
}

export async function removeCostLine(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  costLineId: string,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const stored = await storedScenario(ports, opportunity, actor.id);
  const removed = stored.costLines.find((line) => line.id === costLineId) ?? null;
  if (removed == null) {
    return opportunity;
  }
  const costLines = stored.costLines.filter((line) => line.id !== costLineId);
  const now = ports.clock();
  await ports.scenarios.save(opportunity.id, { ...stored, costLines }, actor.id, now);
  await ports.activities.add(
    memberActivity(
      actor,
      opportunity,
      ActivityKind.COST_LINE_REMOVED,
      now,
      costLineEntries(removed),
    ),
  );
  return settleOpportunity(ports, opportunity);
}

function costLineEntries(line: CostLine): CostLineEntries {
  return {
    amountInCents: line.amountInCents,
    evidence: line.evidence.evidenceClass,
    label: line.label,
    rateInBasisPoints: line.rateInBasisPoints,
    source: line.evidence.source,
  };
}

function inputProblems(inputs: ScenarioInputs): string[] {
  const problems: string[] = [];
  if (evidenceProblem(inputs.salePriceEvidence) != null) {
    problems.push("sale-price-source");
  }
  if (!isWholeOrNull(inputs.salePriceInCents) || !isWholeOrNull(inputs.plannedBidInCents)) {
    problems.push("amount");
  }
  if (!isWholeOrNull(inputs.monthsToSale)) {
    problems.push("months-to-sale");
  }
  if (!Number.isSafeInteger(inputs.targetProfitInCents)) {
    problems.push("target-profit");
  }
  return problems;
}

function costLineProblems(line: CostLine): string[] {
  const problems: string[] = [];
  if (line.label.trim().length === 0) {
    problems.push("label");
  }
  if (evidenceProblem(line.evidence) != null) {
    problems.push("source");
  }
  if (!isWholeOrNull(line.amountInCents) || !isWholeOrNull(line.rateInBasisPoints)) {
    problems.push("amount");
  }
  if (line.isItemized && !canItemize(line.kind)) {
    problems.push("itemized-kind");
  }
  return problems;
}

function isWholeOrNull(amount: number | null): boolean {
  return amount == null || (Number.isSafeInteger(amount) && amount >= 0);
}

export type LotView = {
  acquisitionYear: number | null;
  activities: readonly Activity[];
  analysis: LotAnalysis;
  bids: readonly Bid[];
  decisions: readonly DecisionView[];
  fields: readonly FieldView[];
  opportunity: Opportunity;
  people: readonly Person[];
  saleTerms: SaleTerms;
  saleTermsHistory: readonly SaleTermsVersion[];
  upcomingStage: AuctionStage | null;
  versions: readonly LotVersion[];
};

export type ScenarioInputs = {
  monthsToSale: number | null;
  plannedBidInCents: number | null;
  salePriceEvidence: Evidence;
  salePriceInCents: number | null;
  targetProfitInCents: number;
};

type CostLineEntries = Readonly<Record<string, number | string | null>>;
