import type { InferOutput } from 'valibot';
import { object, string } from 'valibot';
import type { LotJudgment } from '#source/application/lot-judgment';
import type { Opportunity, Person, Ports } from '#source/application/ports';
import type { Tally, VoteChoice } from '#source/domain/decision';
import type { Lot } from '#source/domain/lot';
import type { LotEdit } from '#source/domain/lot-edit';
import { requireGroup, requireOpportunity } from '#source/application/access';
import { memberActivity } from '#source/application/audit';
import { automaticActivity, settleOpportunity } from '#source/application/funnel-automation';
import { AnalysisDepth, judgeRecords } from '#source/application/lot-judgment';
import { listedRecordsOfGroup } from '#source/application/lot-records';
import { namesAmong } from '#source/application/names';
import { ruleFor } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { votersFor } from '#source/application/voters';
import { ActivityKind, LinkKind } from '#source/domain/activity';
import { DecisionSubject, proposalRule, tallyVotes } from '#source/domain/decision';
import { FunnelColumn } from '#source/domain/funnel';
import { ShareMode } from '#source/domain/group';
import {
  changedLotFields,
  editedLot,
  isLinkLocked,
  lockedLotFields,
  LotEditProblem,
  recordedFieldsOf,
} from '#source/domain/lot-edit';
import { confirmedFields } from '#source/domain/lot-evidence';
import { LotStatus } from '#source/domain/lot-status';
import { emptyRecordReading } from '#source/domain/record-reading';

const activeStandings = [LotStatus.ACTIVE] as const;
const MANUAL_ORIGIN = 'manual';
const EDIT_ORIGIN = 'edit';

export async function createOpportunity(
  ports: Ports,
  actor: Person,
  groupId: string,
  lot: Lot,
  links: DocumentLinks,
): Promise<Opportunity> {
  await requireGroup(ports, actor.id, groupId);
  if ((await ports.opportunities.findBySource(groupId, lot.source, lot.sourceIdentifier)) != null) {
    throw new ValidationError(['duplicate']);
  }
  const opportunity = {
    ...newOpportunity(ports, actor, groupId, lot),
    noticeLink: links.noticeLink.trim(),
    propertyRecordLink: links.propertyRecordLink.trim(),
  };
  await ports.opportunities.create(opportunity, actor.id);
  await ports.opportunities.addVersion(opportunity.id, {
    authorName: actor.displayName,
    changedFields: [],
    createdAt: opportunity.createdAt,
    createdBy: actor.id,
    lot,
    origin: MANUAL_ORIGIN,
  });
  await ports.activities.add({
    ...automaticActivity(opportunity, ActivityKind.LOT_CREATED, opportunity.createdAt, {
      origin: MANUAL_ORIGIN,
    }),
    createdBy: actor.id,
    isAutomatic: false,
  });
  return opportunity;
}

export async function editLot(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  edit: LotEdit,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const edited = editedLot(opportunity.lot, edit);
  const changed = changedLotFields(opportunity.lot, edited);
  const locked = lockedLotFields(opportunity.lot);
  const isLinkChanged = edited.link !== opportunity.lot.link;
  const isLockedChange =
    changed.some((field) => locked.includes(field)) ||
    (isLinkChanged && isLinkLocked(opportunity.lot));
  if (isLockedChange) {
    throw new ValidationError([LotEditProblem.LOCKED]);
  }
  if (changed.length === 0 && !isLinkChanged) {
    return opportunity;
  }
  const now = ports.clock();
  const updated = { ...opportunity, lot: edited, updatedAt: now };
  await ports.opportunities.update(updated, { at: now, by: actor.id });
  await ports.opportunities.addVersion(opportunity.id, {
    authorName: actor.displayName,
    changedFields: recordedFieldsOf(changed),
    createdAt: now,
    createdBy: actor.id,
    lot: edited,
    origin: EDIT_ORIGIN,
  });
  await ports.activities.add(
    memberActivity(actor, opportunity, ActivityKind.LOT_CHANGED, now, {
      edited: changed.join(' '),
      origin: EDIT_ORIGIN,
    }),
  );
  return settleOpportunity(ports, updated);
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
  await ports.opportunities.update(updated, { at: now, by: actor.id });
  const changed = changedLinks(opportunity, updated);
  if (changed.length > 0) {
    await ports.activities.add({
      createdAt: now,
      createdBy: actor.id,
      detail: { documents: changed.join(' ') },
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
  statuses: readonly LotStatus[] = activeStandings,
): Promise<OpportunityListItem[]> {
  await requireGroup(ports, actor.id, groupId);
  const [everyone, opportunities, people, records, triageRule, triageVotes] = await Promise.all([
    ports.groups.everyone(groupId),
    ports.opportunities.forGroup(groupId),
    ports.groups.members(groupId),
    listedRecordsOfGroup(ports, groupId),
    ruleFor(ports, groupId, DecisionSubject.TRIAGE),
    ports.votes.latestForGroup(groupId, DecisionSubject.TRIAGE),
  ]);
  const names = await namesAmong(
    ports,
    everyone,
    opportunities.flatMap((opportunity) =>
      opportunity.archive == null ? [] : [opportunity.archive.archivedBy],
    ),
  );
  const items: OpportunityListItem[] = [];
  for (const opportunity of opportunities) {
    if (!statuses.includes(statusOf(opportunity))) {
      continue;
    }
    const votes = triageVotes.get(opportunity.id) ?? [];
    const lotRecords = records.recordsOf(opportunity);
    items.push({
      analysis: judgeRecords(opportunity, lotRecords, null, AnalysisDepth.SUMMARY),
      archive:
        opportunity.archive == null
          ? null
          : {
              archivedAt: opportunity.archive.archivedAt,
              archivedByName: names.get(opportunity.archive.archivedBy) ?? '',
            },
      confirmedFieldCount: confirmedFields(lotRecords.fieldRecords).length,
      myTriageChoice: votes.find((vote) => vote.personId === actor.id)?.choice ?? null,
      opportunity,
      triage: tallyVotes(
        proposalRule(votes, triageRule),
        votersFor(people, lotRecords.members, opportunity.shareMode),
        votes,
      ),
    });
  }
  return items;
}

export function newOpportunity(
  ports: Ports,
  actor: Person,
  groupId: string,
  lot: Lot,
): Opportunity {
  const now = ports.clock();
  return {
    archive: null,
    createdAt: now,
    createdBy: actor.id,
    exitRule: '',
    funnelColumn: FunnelColumn.DISCOVERED,
    groupId,
    id: ports.identifiers(),
    isHeld: false,
    isInLatestList: true,
    lot,
    noticeLink: '',
    propertyRecordLink: '',
    purchaseStructure: null,
    recordReading: emptyRecordReading(),
    shareMode: ShareMode.EQUAL,
    updatedAt: now,
  };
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

export type DocumentLinks = { noticeLink: string; propertyRecordLink: string };

export type LinkUpdate = { noticeLink: string; propertyRecordLink: string; sourceLink: string };

export function statusOf(opportunity: Opportunity): LotStatus {
  return opportunity.archive == null ? LotStatus.ACTIVE : LotStatus.ARCHIVED;
}

export const archiveNoteSchema = object({ archivedAt: string(), archivedByName: string() });

export type ArchiveNote = InferOutput<typeof archiveNoteSchema>;

export type OpportunityListItem = {
  analysis: LotJudgment;
  archive: ArchiveNote | null;
  confirmedFieldCount: number;
  myTriageChoice: VoteChoice | null;
  opportunity: Opportunity;
  triage: Tally;
};
