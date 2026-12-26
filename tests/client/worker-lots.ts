import type { Ports } from '#source/application/ports';
import type { Lot } from '#source/domain/lot';
import type { LocalWorker } from '#tests/client/local-worker';
import type { GroupWithHouse } from '#tests/support/api-client';
import { signIn } from '#source/application/people';
import { serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, groupWithHouse, newGroupPath } from '#tests/support/api-client';
import { importLots } from '#tests/support/lot-setup';

export async function workerGroup(ports?: Ports): Promise<WorkerGroup> {
  const worker = serveLocalWorker(ports);
  const groupPath = await newGroupPath(apiClient(worker.ports));
  return { groupId: groupPath.replace('/api/groups/', ''), worker };
}

export async function workerGroupWithHouse(): Promise<WorkerGroupWithHouse> {
  const worker = serveLocalWorker();
  return { ...(await groupWithHouse(worker.ports)), worker };
}

export async function workerGroupWithLots(lots: ReadonlyArray<Lot>): Promise<WorkerGroup> {
  const { groupId, worker } = await workerGroup();
  const owner = await signIn(worker.ports, 'owner@example.test');
  await importLots(worker.ports, owner, groupId, { lots, origin: 'list.csv' });
  return { groupId, worker };
}

export type WorkerGroup = { groupId: string; worker: LocalWorker };

export type WorkerGroupWithHouse = GroupWithHouse & WorkerGroup;
