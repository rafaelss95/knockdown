import type { InferOutput } from 'valibot';
import { array, enum_, intersect, nullable, number, object, pipe, readonly, string } from 'valibot';
import type { LotAnalysis } from '#source/application/analysis';
import type {
  Opportunity,
  Person,
  Ports,
  SaleTermsVersion,
  StoredCostLine,
} from '#source/application/ports';
import type { CostLine } from '#source/domain/cost-line';
import type { Evidence } from '#source/domain/evidence';
import type { UpcomingStage } from '#source/domain/sale-terms';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { requireOpportunity } from '#source/application/access';
import { analyzeOpportunity, lotAnalysisSchema } from '#source/application/analysis';
import { memberActivity } from '#source/application/audit';
import { bidVerdictSchema, bidView } from '#source/application/bids';
import { debtGroups, debtGroupViewSchema } from '#source/application/debts';
import { settleOpportunity } from '#source/application/funnel-automation';
import { storedScenario } from '#source/application/lot-records';
import {
  activitySchema,
  bidSchema,
  lotVersionSchema,
  opportunitySchema,
  personSchema,
} from '#source/application/ports';
import { ValidationError } from '#source/application/validation-error';
import { approvedCeiling, decisionViews, decisionViewSchema } from '#source/application/votes';
import { ActivityKind } from '#source/domain/activity';
import { afterAuctionEntrySchema, afterAuctionSteps } from '#source/domain/after-auction';
import { BidProgressStatus } from '#source/domain/bid';
import { auctionDateOf } from '#source/domain/calendar';
import {
  comparableSchema,
  comparableSummary,
  comparableSummarySchema,
  pricePerSquareMeter,
} from '#source/domain/comparable';
import { canItemize } from '#source/domain/cost-line';
import { approvedAmountSchema } from '#source/domain/decision';
import { evidenceProblem } from '#source/domain/evidence';
import { isActiveColumn } from '#source/domain/funnel';
import { lotLock, lotLockSchema } from '#source/domain/lot-edit';
import { fieldViewSchema } from '#source/domain/lot-evidence';
import { lotPhotos, lotPhotoSchema, photoCandidates } from '#source/domain/lot-photo';
import { isShareInBasisPoints } from '#source/domain/money';
import { RecordFlag } from '#source/domain/record-reading';
import {
  emptySaleTerms,
  saleTermsChanges,
  SaleTermsPart,
  saleTermsSchema,
} from '#source/domain/sale-terms';

export async function showLot(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  requestedBidInCents: number | null,
): Promise<LotView> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const [
    activities,
    amountApproved,
    analysis,
    bids,
    comparables,
    decisions,
    history,
    people,
    storedTerms,
    versions,
  ] = await Promise.all([
    ports.activities.forOpportunity(opportunity.id),
    approvedCeiling(ports, opportunity),
    analyzeOpportunity(ports, opportunity, actor.id, requestedBidInCents),
    ports.bids.forOpportunity(opportunity.id),
    ports.comparables.forOpportunity(opportunity.id),
    decisionViews(ports, opportunity),
    ports.saleTerms.history(opportunity.id),
    ports.groups.members(opportunity.groupId),
    ports.saleTerms.find(opportunity.id),
    ports.opportunities.versions(opportunity.id),
  ]);
  const saleTerms = storedTerms ?? emptySaleTerms();
  const won = bids.findLast((bid) => bid.progressStatus === BidProgressStatus.WON) ?? null;
  const acquisitionYear = won == null ? null : new Date(won.updatedAt).getUTCFullYear();
  return {
    acquisitionYear,
    activities,
    afterAuction:
      won == null
        ? null
        : afterAuctionSteps({
            hasLease: opportunity.recordReading.flags.includes(RecordFlag.LEASE),
            occupancy: saleTerms.occupancy,
            saleType: opportunity.lot.saleType,
            wonAt: won.updatedAt,
          }),
    analysis,
    approvedCeiling: amountApproved,
    bids: bids.map((bid) => bidView(bid)),
    clashingLots: await clashingLots(ports, opportunity, analysis.upcomingStage),
    comparableSummary: comparableSummary(
      comparables.map((entry) => entry.comparable),
      opportunity.lot.privateAreaInSquareDecimeters ?? opportunity.lot.totalAreaInSquareDecimeters,
    ),
    comparables: comparables.map((entry) => ({
      comparable: entry.comparable,
      createdAt: entry.createdAt,
      createdBy: entry.createdBy,
      id: entry.id,
      pricePerSquareMeterInCents: pricePerSquareMeter(entry.comparable),
    })),
    debtGroups: debtGroups(analysis.debts, acquisitionYear, opportunity.lot.saleType),
    decisions,
    fields: analysis.fields,
    lock: lotLock(opportunity.lot),
    opportunity,
    people,
    photoCandidates: photoCandidates(opportunity.lot, opportunity.createdAt),
    photos: lotPhotos(opportunity.lot, opportunity.createdAt),
    saleTerms,
    saleTermsHistory: changedVersions(history),
    today: auctionDateOf(ports.clock()),
    versions,
  };
}

export async function simulateBid(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  requestedBidInCents: number | null,
): Promise<LotAnalysis> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  return analyzeOpportunity(ports, opportunity, actor.id, requestedBidInCents);
}

function changedVersions(history: readonly SaleTermsVersion[]): readonly SaleTermsChange[] {
  const changes: SaleTermsChange[] = [];
  let previous = emptySaleTerms();
  for (const version of history) {
    changes.push({
      authorName: version.authorName,
      changedParts: saleTermsChanges(previous, version.terms),
      createdAt: version.createdAt,
      terms: version.terms,
    });
    previous = version.terms;
  }
  return changes;
}

async function clashingLots(
  ports: Ports,
  opportunity: Opportunity,
  upcoming: UpcomingStage | null,
): Promise<ClashingLot[]> {
  if (upcoming?.startsAt == null) {
    return [];
  }
  const terms = await ports.saleTerms.checkedForGroup(opportunity.groupId);
  const clashing: ClashingLot[] = [];
  for (const other of await ports.opportunities.forGroup(opportunity.groupId)) {
    const stages = terms.get(other.id)?.terms.stages ?? [];
    const isSameTime = stages.some(
      (stage) => stage.startsOn === upcoming.startsOn && stage.startsAt === upcoming.startsAt,
    );
    const isElsewhere = other.id === opportunity.id || other.archive != null;
    if (isElsewhere || !isActiveColumn(other.funnelColumn) || !isSameTime) {
      continue;
    }
    clashing.push({ address: other.lot.address, opportunityId: other.id });
  }
  return clashing;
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
  await storedScenario(ports, opportunity, actor.id);
  const now = ports.clock();
  await ports.scenarios.saveInputs(opportunity.id, inputs, { at: now, by: actor.id });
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
  if (costLineId != null && !stored.costLines.some((existing) => existing.id === costLineId)) {
    throw new AbsentResourceError();
  }
  const saved: StoredCostLine = { ...line, id: costLineId ?? ports.identifiers() };
  const now = ports.clock();
  await ports.scenarios.saveCostLine(opportunity.id, saved, { at: now, by: actor.id });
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
  const now = ports.clock();
  await ports.scenarios.removeCostLine(opportunity.id, costLineId, { at: now, by: actor.id });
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
    problems.push('sale-price-source');
  }
  if (!isWholeOrNull(inputs.salePriceInCents) || !isWholeOrNull(inputs.plannedBidInCents)) {
    problems.push('amount');
  }
  if (!isWholeOrNull(inputs.monthsToSale)) {
    problems.push('months-to-sale');
  }
  if (!Number.isSafeInteger(inputs.targetProfitInCents)) {
    problems.push('target-profit');
  }
  return problems;
}

function costLineProblems(line: CostLine): string[] {
  const problems: string[] = [];
  if (line.label.trim().length === 0) {
    problems.push('label');
  }
  if (evidenceProblem(line.evidence) != null) {
    problems.push('source');
  }
  if (!isWholeOrNull(line.amountInCents)) {
    problems.push('amount');
  }
  if (line.rateInBasisPoints != null && !isShareInBasisPoints(line.rateInBasisPoints)) {
    problems.push('percentage');
  }
  if (line.isItemized && !canItemize(line.kind)) {
    problems.push('itemized-kind');
  }
  return problems;
}

function isWholeOrNull(amount: number | null): boolean {
  return amount == null || (Number.isSafeInteger(amount) && amount >= 0);
}

const clashingLotSchema = object({ address: string(), opportunityId: string() });
const pricedComparableSchema = object({
  comparable: comparableSchema,
  createdAt: string(),
  createdBy: string(),
  id: string(),
  pricePerSquareMeterInCents: number(),
});
const saleTermsChangeSchema = object({
  authorName: string(),
  changedParts: pipe(array(enum_(SaleTermsPart)), readonly()),
  createdAt: string(),
  terms: saleTermsSchema,
});
export const lotViewSchema = object({
  acquisitionYear: nullable(number()),
  activities: pipe(array(activitySchema), readonly()),
  afterAuction: nullable(pipe(array(afterAuctionEntrySchema), readonly())),
  analysis: lotAnalysisSchema,
  approvedCeiling: nullable(approvedAmountSchema),
  bids: pipe(array(intersect([bidSchema, bidVerdictSchema])), readonly()),
  clashingLots: pipe(array(clashingLotSchema), readonly()),
  comparableSummary: nullable(comparableSummarySchema),
  comparables: pipe(array(pricedComparableSchema), readonly()),
  debtGroups: pipe(array(debtGroupViewSchema), readonly()),
  decisions: pipe(array(decisionViewSchema), readonly()),
  fields: pipe(array(fieldViewSchema), readonly()),
  lock: lotLockSchema,
  opportunity: opportunitySchema,
  people: pipe(array(personSchema), readonly()),
  photoCandidates: pipe(array(lotPhotoSchema), readonly()),
  photos: pipe(array(lotPhotoSchema), readonly()),
  saleTerms: saleTermsSchema,
  saleTermsHistory: pipe(array(saleTermsChangeSchema), readonly()),
  today: string(),
  versions: pipe(array(lotVersionSchema), readonly()),
});

export type ScenarioInputs = {
  monthsToSale: number | null;
  plannedBidInCents: number | null;
  salePriceEvidence: Evidence;
  salePriceInCents: number | null;
  targetProfitInCents: number;
};

type CostLineEntries = Readonly<Record<string, number | string | null>>;

type ClashingLot = InferOutput<typeof clashingLotSchema>;

export type LotView = InferOutput<typeof lotViewSchema>;

export type SaleTermsChange = InferOutput<typeof saleTermsChangeSchema>;
