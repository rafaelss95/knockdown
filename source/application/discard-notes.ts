import type { InferOutput } from 'valibot';
import { enum_, nullable, object, string } from 'valibot';
import type { Person, Ports } from '#source/application/ports';
import { requireGroup } from '#source/application/access';
import { namesFor } from '#source/application/names';
import { ActivityKind } from '#source/domain/activity';
import { memberNamed } from '#source/domain/enum-member';
import { FunnelColumn, MoveReason } from '#source/domain/funnel';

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
  const latestMoves = await ports.activities.latestForGroup(group.id, ActivityKind.CARD_MOVED);
  const names = await namesFor(
    ports,
    group.id,
    [...latestMoves.values()].flatMap((move) => (move.createdBy == null ? [] : [move.createdBy])),
  );
  const notes: DiscardNote[] = [];
  for (const opportunity of await ports.opportunities.forGroup(group.id)) {
    const move = latestMoves.get(opportunity.id);
    if (
      opportunity.archive != null ||
      opportunity.funnelColumn !== FunnelColumn.DISCARDED ||
      move?.detail.to !== FunnelColumn.DISCARDED
    ) {
      continue;
    }
    const reason = String(move.detail.reason ?? '');
    notes.push({
      automaticReason: move.isAutomatic ? memberNamed(Object.values(MoveReason), reason) : null,
      movedAt: move.createdAt,
      movedByName: move.createdBy == null ? null : (names.get(move.createdBy) ?? null),
      opportunityId: opportunity.id,
      reasonText: move.isAutomatic ? null : reason,
    });
  }
  return notes;
}

export const discardNoteSchema = object({
  automaticReason: nullable(enum_(MoveReason)),
  movedAt: string(),
  movedByName: nullable(string()),
  opportunityId: string(),
  reasonText: nullable(string()),
});

export type DiscardNote = InferOutput<typeof discardNoteSchema>;
