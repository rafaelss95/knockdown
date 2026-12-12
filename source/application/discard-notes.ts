import type { Person, Ports } from '#source/application/ports';
import { requireGroup } from '#source/application/access';
import { ActivityKind } from '#source/domain/activity';
import { MoveReason, PipelineColumn } from '#source/domain/pipeline';

export async function archivedLotCount(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<number> {
  const group = await requireGroup(ports, actor.id, groupId);
  const opportunities = await ports.opportunities.forGroup(group.id);
  return opportunities.filter((opportunity) => opportunity.archive != null).length;
}

export async function discardNotes(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<readonly DiscardNote[]> {
  const group = await requireGroup(ports, actor.id, groupId);
  const members = await ports.groups.members(group.id);
  const names = new Map(members.map((person) => [person.id, person.displayName]));
  const latestMoves = await ports.activities.latestForGroup(group.id, ActivityKind.CARD_MOVED);
  const notes: DiscardNote[] = [];
  for (const opportunity of await ports.opportunities.forGroup(group.id)) {
    const move = latestMoves.get(opportunity.id);
    if (
      opportunity.archive != null ||
      opportunity.pipelineColumn !== PipelineColumn.DISCARDED ||
      move?.detail.to !== PipelineColumn.DISCARDED
    ) {
      continue;
    }
    const reason = String(move.detail.reason ?? '');
    notes.push({
      automaticReason: move.isAutomatic
        ? (Object.values(MoveReason).find((member) => member === reason) ?? null)
        : null,
      movedAt: move.createdAt,
      movedByName: move.createdBy == null ? null : (names.get(move.createdBy) ?? null),
      opportunityId: opportunity.id,
      reasonText: move.isAutomatic ? null : reason,
    });
  }
  return notes;
}

export type DiscardNote = {
  readonly automaticReason: MoveReason | null;
  readonly movedAt: string;
  readonly movedByName: string | null;
  readonly opportunityId: string;
  readonly reasonText: string | null;
};
