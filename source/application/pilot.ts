import type { Ports } from '#source/application/ports';
import type { Activity, Person } from '#source/application/stored-records';
import type { Evidence } from '#source/domain/evidence';
import type { PilotMetrics, TimedEvent } from '#source/domain/pilot-metrics';
import { requireGroup } from '#source/application/access';
import { MANUAL_ORIGIN } from '#source/application/opportunities';
import { ActivityKind } from '#source/domain/activity';
import { FunnelColumn, MoveReason } from '#source/domain/funnel';
import { pilotMetrics } from '#source/domain/pilot-metrics';

const PILOT_ACTIVITY_LIMIT = 100_000;
const decidedColumns = new Set<FunnelColumn>([
  FunnelColumn.BID_PLACED,
  FunnelColumn.READY_TO_BID,
  FunnelColumn.WON,
]);
const triageReasons = new Set<string>([MoveReason.TRIAGE_APPROVED, MoveReason.TRIAGE_REJECTED]);

export async function groupPilotMetrics(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<PilotMetrics> {
  await requireGroup(ports, actor.id, groupId);
  const [activities, bidsByOpportunity, opportunities, scenarios] = await Promise.all([
    ports.activities.feed(
      groupId,
      [ActivityKind.CARD_MOVED, ActivityKind.LOT_CREATED],
      PILOT_ACTIVITY_LIMIT,
    ),
    ports.bids.forGroup(groupId),
    ports.opportunities.forGroup(groupId),
    ports.scenarios.forGroup(groupId),
  ]);
  const decidedEvidence: Evidence[] = [];
  for (const opportunity of opportunities) {
    const scenario = scenarios.get(opportunity.id);
    if (scenario == null || !decidedColumns.has(opportunity.funnelColumn)) {
      continue;
    }
    decidedEvidence.push(scenario.salePriceEvidence);
    for (const line of scenario.costLines) {
      decidedEvidence.push(line.evidence);
    }
  }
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
  return activity.kind === ActivityKind.LOT_CREATED && activity.detail.origin !== MANUAL_ORIGIN;
}

function isTriageDecision(activity: Activity): boolean {
  return (
    activity.kind === ActivityKind.CARD_MOVED &&
    triageReasons.has(String(activity.detail.reason ?? ''))
  );
}

function timedEvents(
  activities: ReadonlyArray<Activity>,
  isWanted: (activity: Activity) => boolean,
): ReadonlyArray<TimedEvent> {
  const events: TimedEvent[] = [];
  for (const activity of activities) {
    if (activity.opportunityId == null || !isWanted(activity)) {
      continue;
    }
    events.push({ at: activity.createdAt, opportunityId: activity.opportunityId });
  }
  return events;
}

function firstEvents(events: ReadonlyArray<TimedEvent>): ReadonlyArray<TimedEvent> {
  const first = new Map<string, TimedEvent>();
  for (const event of events.toSorted((one, other) => one.at.localeCompare(other.at))) {
    if (first.has(event.opportunityId)) {
      continue;
    }
    first.set(event.opportunityId, event);
  }
  return [...first.values()];
}
