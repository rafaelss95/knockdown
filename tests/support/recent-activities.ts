import type { Ports } from '#source/application/ports';
import type { Activity } from '#source/application/stored-records';
import { ActivityKind } from '#source/domain/activity';

export function recentActivities(
  ports: Ports,
  groupId: string,
  limit: number,
): Promise<ReadonlyArray<Activity>> {
  return ports.activities.feed(groupId, Object.values(ActivityKind), limit);
}
