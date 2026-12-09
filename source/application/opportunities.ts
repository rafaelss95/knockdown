import type { LotAnalysis } from "#source/application/analysis.ts";
import type { Opportunity, Person, Ports } from "#source/application/ports.ts";
import type { Tally, VoteChoice } from "#source/domain/decision.ts";
import type { Lot } from "#source/domain/lot.ts";
import { requireGroup, requireOpportunity } from "#source/application/access.ts";
import { analyzeRecords, groupRecords } from "#source/application/analysis.ts";
import { automaticActivity, settleOpportunity } from "#source/application/board-automation.ts";
import { ruleFor } from "#source/application/people.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { BoardColumn } from "#source/domain/board.ts";
import { DecisionSubject, tallyVotes } from "#source/domain/decision.ts";
import { ShareMode } from "#source/domain/group.ts";
import { confirmedFields } from "#source/domain/lot-evidence.ts";
import { lotChanges, LotSource, matchesSearch, mergeReportedLot } from "#source/domain/lot.ts";

export enum LinkKind {
  NOTICE = "notice",
  PROPERTY_RECORD = "property-record",
  SOURCE = "source",
}

const MANUAL_ORIGIN = "manual";

export async function createOpportunity(
  ports: Ports,
  actor: Person,
  groupId: string,
  lot: Lot,
  links: DocumentLinks,
): Promise<Opportunity> {
  await requireGroup(ports, actor.id, groupId);
  if ((await ports.opportunities.findBySource(groupId, lot.source, lot.sourceIdentifier)) != null) {
    throw new ValidationError(["duplicate"]);
  }
  const opportunity = await addOpportunity(ports, actor, groupId, lot, links, MANUAL_ORIGIN);
  await ports.activities.add({
    ...automaticActivity(opportunity, ActivityKind.LOT_CREATED, opportunity.createdAt, {
      origin: MANUAL_ORIGIN,
    }),
    createdBy: actor.id,
    isAutomatic: false,
  });
  return opportunity;
}

export async function importLots(
  ports: Ports,
  actor: Person,
  groupId: string,
  lots: readonly Lot[],
  origin: string,
): Promise<ImportSummary> {
  const group = await requireGroup(ports, actor.id, groupId);
  const summary = { changed: 0, created: 0, delisted: 0, skipped: 0, unchanged: 0 };
  const listed = new Set<string>();
  for (const lot of lots) {
    listed.add(lot.sourceIdentifier);
    const existing = await ports.opportunities.findBySource(
      groupId,
      lot.source,
      lot.sourceIdentifier,
    );
    if (existing == null) {
      if (!matchesSearch(lot, group.savedSearch)) {
        summary.skipped += 1;
        continue;
      }
      const created = await addOpportunity(ports, actor, groupId, lot, emptyLinks(), origin);
      await ports.activities.add(
        automaticActivity(created, ActivityKind.LOT_CREATED, created.createdAt, { origin }),
      );
      summary.created += 1;
      continue;
    }
    const isChanged = await recordChanges(ports, actor, existing, lot, origin);
    summary.changed += isChanged ? 1 : 0;
    summary.unchanged += isChanged ? 0 : 1;
  }
  summary.delisted = await markDelisted(ports, groupId, lots, listed);
  await ports.activities.add({
    createdAt: ports.clock(),
    createdBy: actor.id,
    detail: { ...summary, origin },
    groupId,
    isAutomatic: true,
    kind: ActivityKind.LIST_IMPORTED,
    opportunityId: null,
  });
  return summary;
}

export async function updateDocuments(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  links: LinkUpdate,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const now = ports.clock();
  const updated = {
    ...opportunity,
    lot: { ...opportunity.lot, link: links.sourceLink.trim() },
    noticeLink: links.noticeLink.trim(),
    propertyRecordLink: links.propertyRecordLink.trim(),
    updatedAt: now,
  };
  await ports.opportunities.update(updated);
  const changed = changedLinks(opportunity, updated);
  if (changed.length > 0) {
    await ports.activities.add({
      createdAt: now,
      createdBy: actor.id,
      detail: { documents: changed.join(" ") },
      groupId: opportunity.groupId,
      isAutomatic: false,
      kind: ActivityKind.DOCUMENTS_CHANGED,
      opportunityId: opportunity.id,
    });
  }
  return settleOpportunity(ports, updated);
}

export async function listOpportunities(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<OpportunityListItem[]> {
  await requireGroup(ports, actor.id, groupId);
  const people = await ports.groups.members(groupId);
  const voters = people.map((person) => ({ personId: person.id, weight: 1 }));
  const triageRule = await ruleFor(ports, groupId, DecisionSubject.TRIAGE);
  const records = await groupRecords(ports, groupId);
  const triageVotes = await ports.votes.latestForGroup(groupId, DecisionSubject.TRIAGE);
  const items: OpportunityListItem[] = [];
  for (const opportunity of await ports.opportunities.forGroup(groupId)) {
    const votes = triageVotes.get(opportunity.id) ?? [];
    items.push({
      analysis: analyzeRecords(opportunity, records.recordsOf(opportunity), null),
      myTriageChoice: votes.find((vote) => vote.personId === actor.id)?.choice ?? null,
      opportunity,
      triage: tallyVotes(triageRule, voters, votes),
    });
  }
  return items;
}

async function addOpportunity(
  ports: Ports,
  actor: Person,
  groupId: string,
  lot: Lot,
  links: DocumentLinks,
  origin: string,
): Promise<Opportunity> {
  const now = ports.clock();
  const opportunity = {
    boardColumn: BoardColumn.DISCOVERED,
    createdAt: now,
    createdBy: actor.id,
    exitRule: "",
    groupId,
    id: ports.identifiers(),
    isHeld: false,
    isInLatestList: true,
    lot,
    noticeLink: links.noticeLink.trim(),
    propertyRecordLink: links.propertyRecordLink.trim(),
    purchaseStructure: null,
    shareMode: ShareMode.EQUAL,
    updatedAt: now,
  };
  await ports.opportunities.create(opportunity, actor.id);
  await ports.opportunities.addVersion(opportunity.id, {
    authorName: actor.displayName,
    changedFields: [],
    createdAt: now,
    createdBy: actor.id,
    lot,
    origin,
  });
  return opportunity;
}

async function recordChanges(
  ports: Ports,
  actor: Person,
  existing: Opportunity,
  lot: Lot,
  origin: string,
): Promise<boolean> {
  const versions = await ports.opportunities.versions(existing.id);
  const changes = lotChanges(versions.at(-1)?.lot ?? existing.lot, lot);
  if (changes.length === 0) {
    if (!existing.isInLatestList) {
      await ports.opportunities.update({
        ...existing,
        isInLatestList: true,
        updatedAt: ports.clock(),
      });
    }
    return false;
  }
  const now = ports.clock();
  const confirmed = confirmedFields(await ports.lotFields.forOpportunity(existing.id));
  await ports.opportunities.update({
    ...existing,
    isInLatestList: true,
    lot: mergeReportedLot(
      existing.lot,
      lot,
      changes.filter((field) => !confirmed.includes(field)),
    ),
    updatedAt: now,
  });
  await ports.opportunities.addVersion(existing.id, {
    authorName: actor.displayName,
    changedFields: changes,
    createdAt: now,
    createdBy: actor.id,
    lot,
    origin,
  });
  await ports.activities.add(
    automaticActivity(existing, ActivityKind.LOT_CHANGED, now, {
      fields: changes.join(" "),
      origin,
    }),
  );
  return true;
}

async function markDelisted(
  ports: Ports,
  groupId: string,
  lots: readonly Lot[],
  listed: ReadonlySet<string>,
): Promise<number> {
  const states = new Set(lots.map((lot) => lot.state));
  let delistedCount = 0;
  for (const opportunity of await ports.opportunities.forGroup(groupId)) {
    const isTracked =
      opportunity.lot.source === LotSource.CAIXA && states.has(opportunity.lot.state);
    if (!isTracked || listed.has(opportunity.lot.sourceIdentifier) || !opportunity.isInLatestList) {
      continue;
    }
    await ports.opportunities.update({
      ...opportunity,
      isInLatestList: false,
      updatedAt: ports.clock(),
    });
    delistedCount += 1;
  }
  return delistedCount;
}

function changedLinks(previous: Opportunity, next: Opportunity): LinkKind[] {
  const changed: LinkKind[] = [];
  if (previous.noticeLink !== next.noticeLink) {
    changed.push(LinkKind.NOTICE);
  }
  if (previous.propertyRecordLink !== next.propertyRecordLink) {
    changed.push(LinkKind.PROPERTY_RECORD);
  }
  if (previous.lot.link !== next.lot.link) {
    changed.push(LinkKind.SOURCE);
  }
  return changed;
}

function emptyLinks(): DocumentLinks {
  return { noticeLink: "", propertyRecordLink: "" };
}

export type DocumentLinks = {
  noticeLink: string;
  propertyRecordLink: string;
};

export type ImportSummary = {
  changed: number;
  created: number;
  delisted: number;
  skipped: number;
  unchanged: number;
};

export type LinkUpdate = {
  noticeLink: string;
  propertyRecordLink: string;
  sourceLink: string;
};

export type OpportunityListItem = {
  analysis: LotAnalysis;
  myTriageChoice: VoteChoice | null;
  opportunity: Opportunity;
  triage: Tally;
};
