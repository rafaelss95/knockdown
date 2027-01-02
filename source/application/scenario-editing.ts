import type { InferOutput } from 'valibot';
import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import { enum_, intersect, nullable, number, object, string } from 'valibot';
import type { LotAnalysis } from '#source/application/analysis';
import type { DetailEntries } from '#source/application/audit';
import type {
  Ports,
  SaleTermsVersion,
  CheckedSaleTerms,
  StoredComparable,
} from '#source/application/ports';
import type {
  Opportunity,
  Person,
  StoredCostLine,
  StoredInputs,
  Bid,
  Activity,
  LotVersion,
} from '#source/application/stored-records';
import type { DecisionView } from '#source/application/votes';
import type { AfterAuctionEntry } from '#source/domain/after-auction';
import type { CostLine } from '#source/domain/cost-line';
import type { ApprovedAmount } from '#source/domain/decision';
import type { UpcomingStage, Occupancy } from '#source/domain/sale-terms';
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
} from '#source/application/stored-records';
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
import { listSchema } from '#source/domain/list-schema';
import { areaOf } from '#source/domain/lot';
import { lotLock, lotLockSchema } from '#source/domain/lot-edit';
import { lotPhotos, lotPhotoSchema, photoCandidates } from '#source/domain/lot-photo';
import { isShareInBasisPoints, isWholeOrNull } from '#source/domain/money';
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
): Promise<LotView> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const { lot } = opportunity;
  const { analysis, bids, checkedTerms, comparables, history, ...shown } = await viewedRecords(
    ports,
    opportunity,
    actor.id,
  );
  const saleTerms = checkedTerms?.terms ?? emptySaleTerms();
  const won = bids.findLast((bid) => bid.progressStatus === BidProgressStatus.WON) ?? null;
  const acquisitionYear = won == null ? null : instantFrom(won.updatedAt).getUTCFullYear();
  return {
    ...shown,
    afterAuction: won == null ? null : stepsAfter(won, opportunity, saleTerms.occupancy),
    analysis,
    bids: bids.map((bid) => bidView(bid)),
    clashingLots: await clashingLots(ports, opportunity, analysis.upcomingStage),
    comparableSummary: comparableSummary(
      comparables.map((entry) => entry.comparable),
      areaOf(lot),
    ),
    comparables: comparables.map((entry) => ({
      comparable: entry.comparable,
      id: entry.id,
      pricePerSquareMeterInCents: pricePerSquareMeter(entry.comparable),
    })),
    debtGroups: debtGroups(analysis.debts, acquisitionYear, lot.saleType),
    lock: lotLock(lot),
    opportunity,
    photoCandidates: photoCandidates(lot, opportunity.createdAt),
    photos: lotPhotos(lot, opportunity.createdAt),
    saleTerms,
    saleTermsHistory: changedVersions(history),
    today: auctionDateOf(ports.clock()),
  };
}

async function viewedRecords(
  ports: Ports,
  opportunity: Opportunity,
  actorId: string,
): Promise<ViewedRecords> {
  const { groupId, id } = opportunity;
  const [
    activities,
    amountApproved,
    analysis,
    bids,
    checkedTerms,
    comparables,
    decisions,
    history,
    people,
    versions,
  ] = await Promise.all([
    ports.activities.forOpportunity(id),
    approvedCeiling(ports, opportunity),
    analyzeOpportunity(ports, opportunity, actorId, null),
    ports.bids.forOpportunity(id),
    ports.saleTerms.checked(id),
    ports.comparables.forOpportunity(id),
    decisionViews(ports, opportunity),
    ports.saleTerms.history(id),
    ports.groups.members(groupId),
    ports.opportunities.versions(id),
  ]);
  return {
    activities,
    analysis,
    approvedCeiling: amountApproved,
    bids,
    checkedTerms,
    comparables,
    decisions,
    history,
    people,
    versions,
  };
}

function stepsAfter(
  won: Bid,
  { lot, recordReading }: Opportunity,
  occupancy: Occupancy,
): ReadonlyArray<AfterAuctionEntry> {
  return afterAuctionSteps({
    hasLease: recordReading.flags.includes(RecordFlag.LEASE),
    occupancy,
    saleType: lot.saleType,
    wonAt: won.updatedAt,
  });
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

function changedVersions(history: ReadonlyArray<SaleTermsVersion>): ReadonlyArray<SaleTermsChange> {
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
): Promise<ReadonlyArray<ClashingLot>> {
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
  inputs: StoredInputs,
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
    memberActivity(actor, opportunity, {
      createdAt: now,
      entries: {
        monthsToSale: inputs.monthsToSale,
        plannedBidInCents: inputs.plannedBidInCents,
        salePriceEvidence: inputs.salePriceEvidence.evidenceClass,
        salePriceInCents: inputs.salePriceInCents,
        salePriceSource: inputs.salePriceEvidence.source,
        targetProfitInCents: inputs.targetProfitInCents,
      },
      kind: ActivityKind.SCENARIO_CHANGED,
    }),
  );
  return settleOpportunity(ports, opportunity);
}

export async function saveCostLine(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  { costLineId, line }: CostLineSave,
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
    memberActivity(actor, opportunity, {
      createdAt: now,
      entries: costLineEntries(saved),
      kind: ActivityKind.COST_LINE_SAVED,
    }),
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
    memberActivity(actor, opportunity, {
      createdAt: now,
      entries: costLineEntries(removed),
      kind: ActivityKind.COST_LINE_REMOVED,
    }),
  );
  return settleOpportunity(ports, opportunity);
}

function costLineEntries(line: CostLine): DetailEntries {
  return {
    amountInCents: line.amountInCents,
    evidence: line.evidence.evidenceClass,
    label: line.label,
    rateInBasisPoints: line.rateInBasisPoints,
    source: line.evidence.source,
  };
}

function inputProblems(inputs: StoredInputs): ReadonlyArray<string> {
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

function costLineProblems(line: CostLine): ReadonlyArray<string> {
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

const clashingLotSchema = object({ address: string(), opportunityId: string() });
const pricedComparableSchema = object({
  comparable: comparableSchema,
  id: string(),
  pricePerSquareMeterInCents: number(),
});
const saleTermsChangeSchema = object({
  authorName: string(),
  changedParts: listSchema(enum_(SaleTermsPart)),
  createdAt: string(),
  terms: saleTermsSchema,
});
export const lotViewSchema = object({
  activities: listSchema(activitySchema),
  afterAuction: nullable(listSchema(afterAuctionEntrySchema)),
  analysis: lotAnalysisSchema,
  approvedCeiling: nullable(approvedAmountSchema),
  bids: listSchema(intersect([bidSchema, bidVerdictSchema])),
  clashingLots: listSchema(clashingLotSchema),
  comparableSummary: nullable(comparableSummarySchema),
  comparables: listSchema(pricedComparableSchema),
  debtGroups: listSchema(debtGroupViewSchema),
  decisions: listSchema(decisionViewSchema),
  lock: lotLockSchema,
  opportunity: opportunitySchema,
  people: listSchema(personSchema),
  photoCandidates: listSchema(lotPhotoSchema),
  photos: listSchema(lotPhotoSchema),
  saleTerms: saleTermsSchema,
  saleTermsHistory: listSchema(saleTermsChangeSchema),
  today: string(),
  versions: listSchema(lotVersionSchema),
});

type ClashingLot = InferOutput<typeof clashingLotSchema>;

type CostLineSave = { costLineId: string | null; line: CostLine };

export type LotView = InferOutput<typeof lotViewSchema>;

export type SaleTermsChange = InferOutput<typeof saleTermsChangeSchema>;

type ViewedRecords = {
  activities: ReadonlyArray<Activity>;
  analysis: LotAnalysis;
  approvedCeiling: ApprovedAmount | null;
  bids: ReadonlyArray<Bid>;
  checkedTerms: CheckedSaleTerms | null;
  comparables: ReadonlyArray<StoredComparable>;
  decisions: ReadonlyArray<DecisionView>;
  history: ReadonlyArray<SaleTermsVersion>;
  people: ReadonlyArray<Person>;
  versions: ReadonlyArray<LotVersion>;
};
