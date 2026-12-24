import { expect, test } from 'vitest';
import type { HubNamespace } from '#source/adapters/http/live-socket';
import type { Lot } from '#source/domain/lot';
import { refuseEveryone } from '#source/adapters/access/authentication';
import { announceToEveryone } from '#source/adapters/http/live-socket';
import { runDailyJob } from '#source/application/funnel-automation';
import { importLots } from '#source/application/list-import';
import { createGroup, openSearch, saveSearch, signIn } from '#source/application/people';
import { GroupRole } from '#source/domain/group';
import { MAXIMUM_SELECTED_COUNT } from '#source/domain/lot-selection';
import { apiClient } from '#tests/support/api-client';
import { countedDatabase, queriesOf } from '#tests/support/counted-database';
import { ownerGroup } from '#tests/support/lot-setup';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const FREE_PLAN_QUERY_BUDGET = 50;
const FEW_LOT_COUNT = 3;
const MANY_LOT_COUNT = 40;
const CHANGE_ROUND_TRIP_LIMIT = 10;
const SCREEN_ROUND_TRIP_LIMIT = 5;
const DAILY_GROUP_COUNT = 2;
const MOVE_REASON = 'Checked on site';
const RENOVATION_IN_CENTS = 500_000;
const DELETED_ACCOUNT_GROUP_COUNT = 30;
const DELETION_QUERY_BUDGET = 10;
const OWNER_EMAIL = 'owner@example.test';
const PARTNER_EMAIL = 'partner@example.test';
const KEPT_NAME = 'Partner (deleted)';

test('answers each change of a lot in a few round trips to the database', async () => {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const ports = testPorts(database);
  const { group, owner } = await ownerGroup(ports);
  const lots = Array.from({ length: MAXIMUM_SELECTED_COUNT }, (_, index) =>
    sampleLot({ sourceIdentifier: `lot-${String(index)}` }),
  );
  await importLots(ports, owner, group.id, lots, 'list.csv');
  const opportunities = await ports.opportunities.forGroup(group.id);
  const [first] = opportunities;
  const client = apiClient(ports, owner.email);
  const lotPath = `/api/opportunities/${first?.id ?? ''}`;
  await client.get(lotPath);
  const counts = {
    costLine: await queriesOf(counter, async () =>
      client.post(`${lotPath}/cost-lines`, {
        amountInCents: RENOVATION_IN_CENTS,
        evidence: { evidenceClass: 'hypothesis', source: 'Builder' },
        group: 'renovation',
        isItemized: false,
        kind: 'fixed',
        label: 'Paint',
        rateInBasisPoints: null,
        timing: 'before-sale',
      }),
    ),
    lot: await queriesOf(counter, async () => client.get(lotPath)),
    move: await queriesOf(counter, async () =>
      client.post(`/api/groups/${group.id}/move`, {
        opportunityIds: opportunities.map((opportunity) => opportunity.id),
        reason: MOVE_REASON,
        to: 'in-analysis',
      }),
    ),
    vote: await queriesOf(counter, async () =>
      client.post(`${lotPath}/votes`, { choice: 'for', subject: 'triage' }),
    ),
  };
  expect(
    Object.entries(counts).filter(([, queryCount]) => queryCount > CHANGE_ROUND_TRIP_LIMIT),
  ).toEqual([]);
});

test('answers each screen in a few round trips to the database, however many lots it shows', async () => {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const ports = testPorts(database);
  const { group, owner } = await ownerGroup(ports);
  const partner = await signIn(ports, PARTNER_EMAIL);
  await ports.groups.addMember(group.id, partner.id, GroupRole.PARTNER, {
    at: new Date().toISOString(),
    by: owner.id,
  });
  const client = apiClient(ports, partner.email);
  const screenCounts = async (): Promise<Readonly<Record<string, number>>> => {
    const [first] = await ports.opportunities.forGroup(group.id);
    const lotPath = `/api/opportunities/${first?.id ?? ''}`;
    const groupPath = `/api/groups/${group.id}`;
    const count = async (path: string): Promise<number> =>
      queriesOf(counter, async () => {
        await expect(client.get(path)).resolves.toMatchObject({ status: 200 });
      });
    return {
      bids: await count(`${groupPath}/bids`),
      dossier: await count(`${lotPath}/dossier`),
      funnel: await count(`${groupPath}/funnel`),
      groups: await count('/api/groups'),
      imports: await count(`${groupPath}/import`),
      lot: await count(lotPath),
      lots: await count(groupPath),
      notifications: await count('/api/notifications'),
      settings: await count(`${groupPath}/settings`),
      simulation: await count(`${lotPath}/simulation?bid=1000000`),
    };
  };
  const lots = (count: number): readonly Lot[] =>
    Array.from({ length: count }, (_, index) =>
      sampleLot({ sourceIdentifier: `lot-${String(index)}` }),
    );
  await importLots(ports, owner, group.id, lots(FEW_LOT_COUNT), 'few.csv');
  await screenCounts();
  const few = await screenCounts();
  expect(Object.entries(few).filter(([, count]) => count > SCREEN_ROUND_TRIP_LIMIT)).toEqual([]);
  await importLots(ports, owner, group.id, lots(MANY_LOT_COUNT), 'many.csv');
  await expect(screenCounts()).resolves.toEqual(few);
});

test('runs the daily job of every group within the D1 queries of one run', async () => {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const ports = testPorts(database);
  for (let index = 0; index < DAILY_GROUP_COUNT; index += 1) {
    const { group, people } = await groupWithPeople(ports, [`owner-${String(index)}@example.test`]);
    const [owner] = people;
    if (owner != null) {
      await saveSearch(ports, owner, group.id, { ...openSearch(), states: ['SP', 'TO'] });
      await importLots(
        ports,
        owner,
        group.id,
        Array.from({ length: MANY_LOT_COUNT }, (_, lotIndex) =>
          sampleLot({ sourceIdentifier: `lot-${String(lotIndex)}` }),
        ),
        'list.csv',
      );
    }
  }
  const hubs: HubNamespace = {
    get: () => ({ fetch: async () => new Response(null) }),
    idFromName: (name) => ({ toString: () => name }),
  };
  const queryCount = await queriesOf(counter, async () => {
    await expect(runDailyJob(ports)).resolves.toMatchObject({ failures: [] });
    await announceToEveryone(hubs, { authenticate: refuseEveryone(), ports });
  });
  expect(queryCount).toBeLessThanOrEqual(FREE_PLAN_QUERY_BUDGET);
});

test('deletes an account in many groups with the same few queries', async () => {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const ports = testPorts(database);
  const owner = await signIn(ports, OWNER_EMAIL);
  const partner = await signIn(ports, PARTNER_EMAIL);
  for (let index = 0; index < DELETED_ACCOUNT_GROUP_COUNT; index += 1) {
    await createGroup(ports, partner, `Solo ${String(index)}`);
    const shared = await createGroup(ports, owner, `Shared ${String(index)}`);
    await ports.groups.addMember(shared.id, partner.id, GroupRole.PARTNER, {
      at: new Date().toISOString(),
      by: owner.id,
    });
  }
  const queryCount = await queriesOf(counter, async () =>
    apiClient(ports, PARTNER_EMAIL).post('/api/me/delete', { keptName: KEPT_NAME }),
  );
  expect(queryCount).toBeLessThanOrEqual(DELETION_QUERY_BUDGET);
  await expect(ports.groups.forPerson(owner.id)).resolves.toHaveLength(DELETED_ACCOUNT_GROUP_COUNT);
  await expect(ports.people.find(partner.id)).resolves.toMatchObject({ displayName: KEPT_NAME });
});
