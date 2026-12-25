import { parse } from 'valibot';
import { expect, test } from 'vitest';
import type { Ports } from '#source/application/ports';
import { developmentAuthentication } from '#source/adapters/access/authentication';
import { handleRequest } from '#source/adapters/http/application-handler';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { funnelViewSchema, groupLotsViewSchema } from '#source/contract/api';
import { apiClient } from '#tests/support/api-client';
import { importLots } from '#tests/support/lot-setup';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';

const LOT_COUNT = 500;
const MAXIMUM_RENDER_MILLISECONDS = 300;
const MAXIMUM_CARD_CHARACTER_COUNT = 400;
const MAXIMUM_LIST_CHARACTER_COUNT = 80_000;
const MICROSECONDS_PER_MILLISECOND = 1000;
const ROUND_COUNT = 5;
const TEST_TIMEOUT_IN_MILLISECONDS = 30_000;
const OWNER_EMAIL = 'owner@example.test';

async function fiveHundredLots(): Promise<LongList> {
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
  return { groupPath: `/api/groups/${group.id}`, ports };
}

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
    const { groupPath, ports } = await fiveHundredLots();
    for (const path of [
      groupPath,
      `${groupPath}/funnel`,
      `${groupPath}/bids`,
      `${groupPath}/settings`,
      `${groupPath}?status=active&status=archived`,
    ]) {
      const milliseconds = await fastestRender(ports, path);
      expect(milliseconds).toBeLessThan(MAXIMUM_RENDER_MILLISECONDS);
    }
  },
  TEST_TIMEOUT_IN_MILLISECONDS,
);

test(
  'answers the lot list and the funnel with only what their screens show',
  async () => {
    const { groupPath, ports } = await fiveHundredLots();
    const client = apiClient(ports, OWNER_EMAIL);
    const list = await client.get(groupPath);
    const listText = await list.text();
    expect(JSON.parse(listText)).toEqual(parse(groupLotsViewSchema, JSON.parse(listText)));
    expect(listText.length).toBeLessThan(MAXIMUM_LIST_CHARACTER_COUNT);
    const funnel = await client.get(`${groupPath}/funnel`);
    const funnelText = await funnel.text();
    expect(JSON.parse(funnelText)).toEqual(parse(funnelViewSchema, JSON.parse(funnelText)));
    expect(funnelText.length).toBeLessThan(MAXIMUM_CARD_CHARACTER_COUNT * LOT_COUNT);
  },
  TEST_TIMEOUT_IN_MILLISECONDS,
);

type LongList = { groupPath: string; ports: Ports };
