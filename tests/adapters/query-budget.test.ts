import { expect, test } from 'vitest';
import { importLots } from '#source/application/list-import';
import { createGroup, signIn } from '#source/application/people';
import { GroupRole } from '#source/domain/group';
import { MAXIMUM_SELECTED_COUNT } from '#source/domain/lot-selection';
import { apiClient } from '#tests/support/api-client';
import { countedDatabase, queriesOf } from '#tests/support/counted-database';
import { ownerGroup } from '#tests/support/lot-setup';
import { sampleLot, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const FREE_PLAN_QUERY_BUDGET = 50;
const MOVE_REASON = 'Checked on site';
const RENOVATION_IN_CENTS = 500_000;
const DELETED_ACCOUNT_GROUP_COUNT = 30;
const DELETION_QUERY_BUDGET = 10;
const OWNER_EMAIL = 'owner@example.test';
const PARTNER_EMAIL = 'partner@example.test';
const KEPT_NAME = 'Partner (deleted)';

test('answers each lot request within the D1 queries of one Free plan request', async () => {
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
    Object.entries(counts).filter(([, queryCount]) => queryCount > FREE_PLAN_QUERY_BUDGET),
  ).toEqual([]);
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
