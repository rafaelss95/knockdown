import { expect, test } from 'vitest';
import type { Ports } from '#source/application/ports';
import { developmentAuthentication } from '#source/adapters/access/authentication';
import { handleRequest } from '#source/adapters/http/application-handler';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { importLots } from '#tests/support/lot-setup';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

const LOT_COUNT = 500;
const MAXIMUM_RENDER_MILLISECONDS = 300;
const MICROSECONDS_PER_MILLISECOND = 1000;
const ROUND_COUNT = 5;
const TEST_TIMEOUT_IN_MILLISECONDS = 30_000;
const OWNER_EMAIL = 'owner@example.test';

async function fastestRender(ports: Ports, path: string): Promise<number> {
  const dependencies = { authenticate: developmentAuthentication(OWNER_EMAIL), ports };
  const durations: number[] = [];
  for (let round = 0; round < ROUND_COUNT; round += 1) {
    const started = process.threadCpuUsage();
    const response = await handleRequest(new Request(`http://localhost${path}`), dependencies);
    await response.text();
    expect(response.status).toBe(HttpResponseStatus.OK);
    const { system, user } = process.threadCpuUsage(started);
    durations.push((system + user) / MICROSECONDS_PER_MILLISECOND);
  }
  return Math.min(...durations);
}

test(
  'answers the screens of a group with 500 lots within the performance requirement',
  async () => {
    const ports = testPorts();
    const { group, people } = await groupWithPeople(ports, [OWNER_EMAIL]);
    const [owner] = people;
    if (owner == null) {
      throw new RangeError('missing owner');
    }
    const lots = Array.from({ length: LOT_COUNT }, (_, index) =>
      sampleLot({ sourceIdentifier: `lot-${String(index)}` }),
    );
    await importLots(ports, owner, group.id, lots, 'list.csv');
    for (const path of [
      `/api/groups/${group.id}`,
      `/api/groups/${group.id}/funnel`,
      `/api/groups/${group.id}/bids`,
      `/api/groups/${group.id}/settings`,
      `/api/groups/${group.id}?status=active&status=archived`,
    ]) {
      const milliseconds = await fastestRender(ports, path);
      expect(milliseconds).toBeLessThan(MAXIMUM_RENDER_MILLISECONDS);
    }
  },
  TEST_TIMEOUT_IN_MILLISECONDS,
);
