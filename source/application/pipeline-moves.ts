import type { SelectionResult } from '#source/application/lot-archive';
import type { Activity, Opportunity, Person, Ports } from '#source/application/ports';
import type { PipelineColumn } from '#source/domain/pipeline';
import { requireGroup, requireOpportunity } from '#source/application/access';
import { selectedOpportunities } from '#source/application/lot-archive';
import { settleOpportunity } from '#source/application/pipeline-automation';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { SelectionProblem } from '#source/domain/lot-selection';
import {
  isHoldingMove,
  ManualMoveProblem,
  manualMoveProblem,
  MoveReason,
  pipelineColumnNamed,
} from '#source/domain/pipeline';

const feedKinds = [
  ActivityKind.BID_RECORDED,
  ActivityKind.BID_UNDONE,
  ActivityKind.CARD_MOVED,
  ActivityKind.DAILY_RUN,
  ActivityKind.DOCUMENTS_CHANGED,
  ActivityKind.LIST_CHECKED,
  ActivityKind.LIST_IMPORTED,
  ActivityKind.LOT_ARCHIVED,
  ActivityKind.LOT_CHANGED,
  ActivityKind.LOT_CREATED,
  ActivityKind.LOT_RESTORED,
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
  if (opportunity.archive != null) {
    throw new ValidationError([SelectionProblem.ARCHIVED]);
  }
  const problem = manualMoveProblem(opportunity.pipelineColumn, to, reason);
  if (problem != null) {
    throw new ValidationError([problem]);
  }
  return moveOpportunity(ports, actor, opportunity, { reason, to });
}

export async function classifyLots(
  ports: Ports,
  actor: Person,
  groupId: string,
  request: ClassifyRequest,
): Promise<SelectionResult> {
  const selected = await selectedOpportunities(ports, actor, groupId, request.opportunityIds);
  const moving: Opportunity[] = [];
  for (const opportunity of selected) {
    if (opportunity.archive != null) {
      throw new ValidationError([SelectionProblem.ARCHIVED]);
    }
    const problem = manualMoveProblem(opportunity.pipelineColumn, request.to, request.reason);
    switch (problem) {
      case ManualMoveProblem.REASON_REQUIRED:
        throw new ValidationError([problem]);
      case ManualMoveProblem.SAME_COLUMN:
        break;
      case null:
        moving.push(opportunity);
        break;
    }
  }
  for (const opportunity of moving) {
    await moveOpportunity(ports, actor, opportunity, request);
  }
  return { changedCount: moving.length, keptCount: selected.length - moving.length };
}

export async function undoAutomaticMove(
  ports: Ports,
  actor: Person,
  opportunityId: string,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const latest = await ports.activities.latest(opportunity.id, ActivityKind.CARD_MOVED);
  const previous = latest == null ? null : automaticMoveOrigin(latest, opportunity);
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
  await ports.opportunities.update(resumed, { at: resumed.updatedAt, by: actor.id });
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
    entries.push({
      activity,
      canUndo: isUndoableMove(activity, opportunity, movedIds),
      opportunity,
    });
  }
  return entries;
}

export function isUndoableMove(
  activity: Activity,
  opportunity: Opportunity | null,
  movedIds: Set<string>,
): boolean {
  const isLatestMove =
    activity.kind === ActivityKind.CARD_MOVED &&
    opportunity != null &&
    !movedIds.has(opportunity.id);
  if (!isLatestMove) {
    return false;
  }
  movedIds.add(opportunity.id);
  return automaticMoveOrigin(activity, opportunity) != null;
}

function automaticMoveOrigin(activity: Activity, opportunity: Opportunity): PipelineColumn | null {
  const to = pipelineColumnNamed(String(activity.detail.to ?? ''));
  if (!activity.isAutomatic || to !== opportunity.pipelineColumn) {
    return null;
  }
  return pipelineColumnNamed(String(activity.detail.from ?? ''));
}

async function moveOpportunity(
  ports: Ports,
  actor: Person,
  opportunity: Opportunity,
  move: RequestedMove,
): Promise<Opportunity> {
  const isHeld = isHoldingMove(opportunity.pipelineColumn, move.to);
  const reason = move.reason.trim();
  const moved = await recordManualMove(ports, actor, opportunity, move.to, reason, isHeld);
  return isHeld ? moved : settleOpportunity(ports, moved);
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
  await ports.opportunities.update(moved, { at: now, by: actor.id });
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

type ClassifyRequest = RequestedMove & SelectionRequest;

export type FeedEntry = {
  readonly activity: Activity;
  readonly canUndo: boolean;
  readonly opportunity: Opportunity | null;
};

type RequestedMove = { readonly reason: string; readonly to: PipelineColumn };

type SelectionRequest = { readonly opportunityIds: readonly string[] };
