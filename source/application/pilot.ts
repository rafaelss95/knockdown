import type { Activity, Person, Ports } from '#source/application/ports.ts';
import type { Evidence } from '#source/domain/evidence.ts';
import type { PilotMetrics } from '#source/domain/pilot-metrics.ts';
import { requireGroup } from '#source/application/access.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { pilotMetrics } from '#source/domain/pilot-metrics.ts';
import { PipelineColumn, MoveReason } from '#source/domain/pipeline.ts';

const PILOT_ACTIVITY_LIMIT = 100_000;
const MANUAL_ORIGIN = 'manual';
const decidedColumns = new Set<PipelineColumn>([
  PipelineColumn.BID_PLACED,
  PipelineColumn.READY_TO_BID,
  PipelineColumn.WON,
]);
const triageReasons = new Set<string>([MoveReason.TRIAGE_APPROVED, MoveReason.TRIAGE_REJECTED]);

export async function groupPilotMetrics(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<PilotMetrics> {
  await requireGroup(ports, actor.id, groupId);
  const activities = await ports.activities.feed(
    groupId,
    [ActivityKind.CARD_MOVED, ActivityKind.LOT_CREATED],
    PILOT_ACTIVITY_LIMIT,
  );
  const scenarios = await ports.scenarios.forGroup(groupId);
  const decidedEvidence: Evidence[] = [];
  for (const opportunity of await ports.opportunities.forGroup(groupId)) {
    const scenario = scenarios.get(opportunity.id);
    if (scenario == null || !decidedColumns.has(opportunity.pipelineColumn)) {
      continue;
    }
    decidedEvidence.push(scenario.salePriceEvidence);
    for (const line of scenario.costLines) {
      decidedEvidence.push(line.evidence);
    }
  }
  const bidsByOpportunity = await ports.bids.forGroup(groupId);
  const bids = [...bidsByOpportunity.values()].flat();
  return pilotMetrics({
    bids,
    creations: timedEvents(activities, (activity) => isImportCreation(activity)),
    decidedEvidence,
    now: ports.clock(),
    triageDecisions: firstEvents(timedEvents(activities, (activity) => isTriageDecision(activity))),
  });
}

function isImportCreation(activity: Activity): boolean {
  return activity.kind === ActivityKind.LOT_CREATED && activity.detail['origin'] !== MANUAL_ORIGIN;
}

function isTriageDecision(activity: Activity): boolean {
  return (
    activity.kind === ActivityKind.CARD_MOVED &&
    triageReasons.has(String(activity.detail['reason'] ?? ''))
  );
}

function timedEvents(
  activities: readonly Activity[],
  isWanted: (activity: Activity) => boolean,
): TimedEvent[] {
  const events: TimedEvent[] = [];
  for (const activity of activities) {
    if (activity.opportunityId == null || !isWanted(activity)) {
      continue;
    }
    events.push({ at: activity.createdAt, opportunityId: activity.opportunityId });
  }
  return events;
}

function firstEvents(events: readonly TimedEvent[]): TimedEvent[] {
  const first = new Map<string, TimedEvent>();
  for (const event of events.toSorted((one, other) => one.at.localeCompare(other.at))) {
    if (first.has(event.opportunityId)) {
      continue;
    }
    first.set(event.opportunityId, event);
  }
  return [...first.values()];
}

type TimedEvent = {
  at: string;
  opportunityId: string;
};
