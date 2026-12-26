import type { Ports } from '#source/application/ports';
import type { Activity, ActivityDetail } from '#source/application/stored-records';
import { ActivityKind } from '#source/domain/activity';

export function recentActivities(
  ports: Ports,
  groupId: string,
  limit: number,
): Promise<ReadonlyArray<Activity>> {
  return ports.activities.feed(groupId, Object.values(ActivityKind), limit);
}

export function detailsOf(
  activities: ReadonlyArray<Activity>,
  kind: ActivityKind,
): ReadonlyArray<ActivityDetail> {
  const details: ActivityDetail[] = [];
  for (const activity of activities) {
    if (activity.kind !== kind) {
      continue;
    }
    details.push(activity.detail);
  }
  return details;
}
