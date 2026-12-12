import type { Person } from '#source/application/ports';
import type { Lot } from '#source/domain/lot';
import type { LocalWorker } from '#tests/client/local-worker';
import { importLots } from '#source/application/list-import';
import { signIn } from '#source/application/people';
import { serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, newGroupPath } from '#tests/support/api-client';

export async function workerGroup(): Promise<WorkerGroupPath> {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  return { groupId: groupPath.replace('/api/groups/', ''), groupPath, worker };
}

export async function workerGroupWithLots(
  lots: readonly Lot[],
  fileName = 'list.csv',
): Promise<WorkerGroup> {
  const { groupId, worker } = await workerGroup();
  const owner = await signIn(worker.ports, 'owner@example.test');
  await importLots(worker.ports, owner, groupId, lots, fileName);
  return { groupId, owner, worker };
}

export type WorkerGroup = { groupId: string; owner: Person; worker: LocalWorker };

export type WorkerGroupPath = { groupId: string; groupPath: string; worker: LocalWorker };
