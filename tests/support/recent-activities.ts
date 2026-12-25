import type { Activity, Ports } from '#source/application/ports';
import { ActivityKind } from '#source/domain/activity';

export async function recentActivities(
  ports: Ports,
  groupId: string,
  limit: number,
): Promise<readonly Activity[]> {
  return ports.activities.feed(groupId, Object.values(ActivityKind), limit);
}
