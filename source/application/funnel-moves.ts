import type { SelectionResult } from '#source/application/lot-archive';
import type { MovedCard, Ports } from '#source/application/ports';
import type { Activity, Opportunity, Person } from '#source/application/stored-records';
import type { FunnelColumn } from '#source/domain/funnel';
import { requireOpportunity } from '#source/application/access';
import { memberActivity } from '#source/application/audit';
import { settleOpportunities, settleOpportunity } from '#source/application/funnel-automation';
import { selectedOpportunities } from '#source/application/lot-archive';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import {
  isHoldingMove,
  ManualMoveProblem,
  manualMoveProblem,
  MoveReason,
  funnelColumnNamed,
} from '#source/domain/funnel';
import { SelectionProblem } from '#source/domain/lot-selection';

export async function moveCard(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  { reason, to }: CardMove,
): Promise<Opportunity> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  if (opportunity.archive != null) {
    throw new ValidationError([SelectionProblem.ARCHIVED]);
  }
  const problem = manualMoveProblem(opportunity.funnelColumn, to, reason);
  if (problem != null) {
    throw new ValidationError([problem]);
  }
  return moveOpportunity(ports, actor, opportunity, { reason, to });
}

export async function moveLots(
  ports: Ports,
  actor: Person,
  groupId: string,
  request: LotMoveRequest,
): Promise<SelectionResult> {
  const selected = await selectedOpportunities(ports, actor, groupId, request.opportunityIds);
  const moving: Opportunity[] = [];
  for (const opportunity of selected) {
    if (opportunity.archive != null) {
      throw new ValidationError([SelectionProblem.ARCHIVED]);
    }
    const problem = manualMoveProblem(opportunity.funnelColumn, request.to, request.reason);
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
  const moved = await recordManualMoves(ports, actor, moving, {
    reason: request.reason.trim(),
    to: request.to,
  });
  await settleOpportunities(
    ports,
    groupId,
    moved.map((opportunity) => opportunity.id),
  );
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
  return recordManualMove(ports, actor, opportunity, {
    isHeld: true,
    reason: MoveReason.UNDONE,
    to: previous,
  });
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

function automaticMoveOrigin(activity: Activity, opportunity: Opportunity): FunnelColumn | null {
  const to = funnelColumnNamed(String(activity.detail.to ?? ''));
  if (!activity.isAutomatic || to !== opportunity.funnelColumn) {
    return null;
  }
  return funnelColumnNamed(String(activity.detail.from ?? ''));
}

async function moveOpportunity(
  ports: Ports,
  actor: Person,
  opportunity: Opportunity,
  move: RequestedMove,
): Promise<Opportunity> {
  const isHeld = isHoldingMove(opportunity.funnelColumn, move.to);
  const reason = move.reason.trim();
  const moved = await recordManualMove(ports, actor, opportunity, { isHeld, reason, to: move.to });
  return isHeld ? moved : settleOpportunity(ports, moved);
}

async function recordManualMove(
  ports: Ports,
  actor: Person,
  opportunity: Opportunity,
  { isHeld, reason, to }: HeldMove,
): Promise<Opportunity> {
  const now = ports.clock();
  const moved = { ...opportunity, funnelColumn: to, isHeld, updatedAt: now };
  await ports.opportunities.moveCards([movedCard(actor, opportunity, moved, reason)], {
    at: now,
    by: actor.id,
  });
  return moved;
}

async function recordManualMoves(
  ports: Ports,
  actor: Person,
  opportunities: ReadonlyArray<Opportunity>,
  { reason, to }: CardMove,
): Promise<ReadonlyArray<Opportunity>> {
  const now = ports.clock();
  const movedOpportunities = opportunities.map((opportunity) => ({
    ...opportunity,
    funnelColumn: to,
    isHeld: isHoldingMove(opportunity.funnelColumn, to),
    updatedAt: now,
  }));
  await ports.opportunities.moveCards(
    opportunities.map((opportunity, index) =>
      movedCard(actor, opportunity, movedOpportunities[index] ?? opportunity, reason),
    ),
    { at: now, by: actor.id },
  );
  return movedOpportunities;
}

function movedCard(
  actor: Person,
  opportunity: Opportunity,
  moved: Opportunity,
  reason: string,
): MovedCard {
  return {
    activity: memberActivity(actor, opportunity, {
      createdAt: moved.updatedAt,
      entries: { from: opportunity.funnelColumn, reason, to: moved.funnelColumn },
      kind: ActivityKind.CARD_MOVED,
    }),
    funnelColumn: moved.funnelColumn,
    id: opportunity.id,
    isHeld: moved.isHeld,
  };
}

type LotMoveRequest = RequestedMove & SelectionRequest;

type RequestedMove = { reason: string; to: FunnelColumn };

type SelectionRequest = { opportunityIds: ReadonlyArray<string> };

type HeldMove = { isHeld: boolean; reason: string; to: FunnelColumn };

type CardMove = { reason: string; to: FunnelColumn };
