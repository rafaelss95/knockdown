import type { InferOutput } from 'valibot';
import { array, nullable, object, pipe, readonly, string } from 'valibot';
import type { Person, Ports } from '#source/application/ports';
import { requireGroup } from '#source/application/access';
import { keptImportFileIds } from '#source/application/import-files';
import { activitySchema } from '#source/application/ports';
import { ActivityKind } from '#source/domain/activity';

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
  fileIds: pipe(array(string()), readonly()),
  lastCheck: nullable(activitySchema),
  runs: pipe(array(activitySchema), readonly()),
  states: pipe(array(string()), readonly()),
});

export type ImportHistory = InferOutput<typeof importHistorySchema>;
