import type { InferOutput } from 'valibot';
import { nullable, object, string } from 'valibot';
import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import { requireGroup } from '#source/application/access';
import { keptImportFileIds } from '#source/application/import-files';
import { activitySchema } from '#source/application/stored-records';
import { ActivityKind } from '#source/domain/activity';
import { listSchema } from '#source/domain/list-schema';

const RUN_COUNT = 20;

export async function importHistory(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<ImportHistory> {
  const group = await requireGroup(ports, actor.id, groupId);
  const [lastCheck] = await ports.activities.feed(groupId, [ActivityKind.LIST_CHECKED], 1);
  return {
    fileIds: await keptImportFileIds(ports, groupId),
    lastCheck: lastCheck ?? null,
    runs: await ports.activities.feed(groupId, [ActivityKind.LIST_IMPORTED], RUN_COUNT),
    states: group.savedSearch.states,
  };
}

export const importHistorySchema = object({
  fileIds: listSchema(string()),
  lastCheck: nullable(activitySchema),
  runs: listSchema(activitySchema),
  states: listSchema(string()),
});

export type ImportHistory = InferOutput<typeof importHistorySchema>;
