import type { JudgingRecords } from '#source/application/lot-judgment';
import type { Ports } from '#source/application/ports';
import type {
  DealMember,
  GroupAssumptions,
  LotVersion,
  Opportunity,
  StoredCostLine,
  StoredReview,
  StoredScenario,
} from '#source/application/stored-records';
import type { ChecklistAnswer } from '#source/domain/diligence';
import type { FieldVersion } from '#source/domain/lot-evidence';
import { emptyAssumptions, usesGroupAssumptions } from '#source/application/assumptions';
import { costTemplate } from '#source/application/cost-template';
import { EvidenceClass } from '#source/domain/evidence';
import { Occupancy } from '#source/domain/sale-terms';

const missingEvidence = { evidenceClass: EvidenceClass.MISSING, source: '' };

export async function groupAssumptions(ports: Ports, groupId: string): Promise<GroupAssumptions> {
  const group = await ports.groups.find(groupId);
  return group?.assumptions ?? emptyAssumptions();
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

export async function lotRecords(
  ports: Ports,
  opportunity: Opportunity,
  actorId: string | null,
): Promise<LotRecords> {
  const [answers, assumptions, debts, fieldRecords, members, reviews, saleTerms, stored, versions] =
    await Promise.all([
      ports.checklists.answers(opportunity.id),
      groupAssumptions(ports, opportunity.groupId),
      ports.debts.forOpportunity(opportunity.id),
      ports.lotFields.forOpportunity(opportunity.id),
      ports.deals.members(opportunity.id),
      ports.reviews.forOpportunity(opportunity.id),
      ports.saleTerms.checked(opportunity.id),
      storedScenario(ports, opportunity, actorId),
      ports.opportunities.versions(opportunity.id),
    ]);
  return {
    answers,
    assumptions,
    debts,
    fieldRecords,
    members,
    now: ports.clock(),
    reviews,
    saleTerms,
    stored,
    versions,
  };
}

export async function listedRecordsOfGroup(
  ports: Ports,
  groupId: string,
): Promise<GroupRecords<ListedRecords>> {
  const [assumptions, debts, fieldRecords, members, saleTerms, scenarios] = await Promise.all([
    groupAssumptions(ports, groupId),
    ports.debts.forGroup(groupId),
    ports.lotFields.forGroup(groupId),
    ports.deals.membersForGroup(groupId),
    ports.saleTerms.checkedForGroup(groupId),
    ports.scenarios.forGroup(groupId),
  ]);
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

export async function lotRecordsOfGroup(
  ports: Ports,
  groupId: string,
): Promise<GroupRecords<LotRecords>> {
  const [answers, listed, reviews, versions] = await Promise.all([
    ports.checklists.answersForGroup(groupId),
    listedRecordsOfGroup(ports, groupId),
    ports.reviews.forGroup(groupId),
    ports.opportunities.versionsOfRecordedLots(groupId),
  ]);
  return {
    recordsOf: (opportunity) => ({
      ...listed.recordsOf(opportunity),
      answers: answers.get(opportunity.id) ?? [],
      reviews: reviews.get(opportunity.id) ?? [],
      versions: versions.get(opportunity.id) ?? [],
    }),
  };
}

export async function assumedLotCount(ports: Ports, groupId: string): Promise<number> {
  const [assumptions, opportunities, saleTerms, scenarios] = await Promise.all([
    groupAssumptions(ports, groupId),
    ports.opportunities.forGroup(groupId),
    ports.saleTerms.checkedForGroup(groupId),
    ports.scenarios.forGroup(groupId),
  ]);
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

function defaultCostLines(identifiers: () => string): ReadonlyArray<StoredCostLine> {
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
  costLines: ReadonlyArray<StoredCostLine>,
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

type DiligenceRecords = {
  answers: ReadonlyArray<ChecklistAnswer>;
  reviews: ReadonlyArray<StoredReview>;
  versions: ReadonlyArray<LotVersion>;
};

type GroupRecords<T> = { recordsOf: (opportunity: Opportunity) => T };

type ListedRecords = JudgingRecords & MemberRecords;

export type LotRecords = DiligenceRecords & ListedRecords;

type MemberRecords = {
  fieldRecords: ReadonlyArray<FieldVersion>;
  members: ReadonlyArray<DealMember>;
};
