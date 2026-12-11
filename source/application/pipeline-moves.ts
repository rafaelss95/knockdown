import type { Activity, Opportunity, Person, Ports } from '#source/application/ports.ts';
import type { PipelineColumn } from '#source/domain/pipeline.ts';
import { requireGroup, requireOpportunity } from '#source/application/access.ts';
import { settleOpportunity } from '#source/application/pipeline-automation.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import {
  pipelineColumnNamed,
  isHoldingMove,
  manualMoveProblem,
  MoveReason,
} from '#source/domain/pipeline.ts';

const feedKinds = [
  ActivityKind.BID_RECORDED,
  ActivityKind.BID_UNDONE,
  ActivityKind.CARD_MOVED,
  ActivityKind.DAILY_RUN,
  ActivityKind.DOCUMENTS_CHANGED,
  ActivityKind.LIST_CHECKED,
  ActivityKind.LIST_IMPORTED,
  ActivityKind.LOT_CHANGED,
  ActivityKind.LOT_CREATED,
  ActivityKind.SALE_TERMS_CHANGED,
  ActivityKind.SALE_TERMS_CHECKED,
  ActivityKind.SETTINGS_CHANGED,
  ActivityKind.VOTE_CAST,
] as const;

export async function moveCard(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  to: PipelineColumn,
  reason: string,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const problem = manualMoveProblem(opportunity.pipelineColumn, to, reason);
  if (problem != null) {
    throw new ValidationError([problem]);
  }
  const isHeld = isHoldingMove(opportunity.pipelineColumn, to);
  const moved = await recordManualMove(ports, actor, opportunity, to, reason.trim(), isHeld);
  return isHeld ? moved : settleOpportunity(ports, moved);
}

export async function undoAutomaticMove(
  ports: Ports,
  actor: Person,
  opportunityId: string,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const latest = await ports.activities.latest(opportunity.id, ActivityKind.CARD_MOVED);
  const previous = latest == null ? null : undoTarget(latest, opportunity);
  if (previous == null) {
    throw new ValidationError(['undo']);
  }
  return recordManualMove(ports, actor, opportunity, previous, MoveReason.UNDONE, true);
}

export async function resumeAutomaticMoves(
  ports: Ports,
  actor: Person,
  opportunityId: string,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const resumed = { ...opportunity, isHeld: false, updatedAt: ports.clock() };
  await ports.opportunities.update(resumed);
  return settleOpportunity(ports, resumed);
}

export async function activityFeed(
  ports: Ports,
  actor: Person,
  groupId: string,
  limit: number,
): Promise<FeedEntry[]> {
  await requireGroup(ports, actor.id, groupId);
  const groupOpportunities = await ports.opportunities.forGroup(groupId);
  const opportunities = new Map(
    groupOpportunities.map((opportunity) => [opportunity.id, opportunity]),
  );
  const movedIds = new Set<string>();
  const entries: FeedEntry[] = [];
  for (const activity of await ports.activities.feed(groupId, feedKinds, limit)) {
    const opportunity = opportunities.get(activity.opportunityId ?? '') ?? null;
    const isLatestMove =
      activity.kind === ActivityKind.CARD_MOVED &&
      opportunity != null &&
      !movedIds.has(opportunity.id);
    if (isLatestMove) {
      movedIds.add(opportunity.id);
    }
    entries.push({
      activity,
      canUndo: isLatestMove && undoTarget(activity, opportunity) != null,
      opportunity,
    });
  }
  return entries;
}

function undoTarget(activity: Activity, opportunity: Opportunity): PipelineColumn | null {
  const to = pipelineColumnNamed(String(activity.detail['to'] ?? ''));
  if (!activity.isAutomatic || to !== opportunity.pipelineColumn) {
    return null;
  }
  return pipelineColumnNamed(String(activity.detail['from'] ?? ''));
}

async function recordManualMove(
  ports: Ports,
  actor: Person,
  opportunity: Opportunity,
  to: PipelineColumn,
  reason: string,
  isHeld: boolean,
): Promise<Opportunity> {
  const now = ports.clock();
  const moved = { ...opportunity, isHeld, pipelineColumn: to, updatedAt: now };
  await ports.opportunities.update(moved);
  await ports.activities.add({
    createdAt: now,
    createdBy: actor.id,
    detail: { from: opportunity.pipelineColumn, reason, to },
    groupId: opportunity.groupId,
    isAutomatic: false,
    kind: ActivityKind.CARD_MOVED,
    opportunityId: opportunity.id,
  });
  return moved;
}

export type FeedEntry = {
  activity: Activity;
  canUndo: boolean;
  opportunity: Opportunity | null;
};
