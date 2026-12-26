import { expect, test } from 'vitest';
import type { Database, Row } from '#source/adapters/database/database';
import type { Ports } from '#source/application/ports';
import type { Opportunity, Person, PurchaseGroup } from '#source/application/stored-records';
import { joinDeal } from '#source/application/deal';
import { recordDebt, removeDebt } from '#source/application/debts';
import { acceptInvitation, inviteMember } from '#source/application/invitations';
import { removeMember, showGroup } from '#source/application/people';
import { DebtKind } from '#source/domain/debt';
import { importedSampleLot, partnerGroup } from '#tests/support/lot-setup';
import { testPorts } from '#tests/support/ports';
import { sampleDebt } from '#tests/support/sample-debt';
import { sqliteDatabase } from '#tests/support/sqlite-database';

async function setup(): Promise<Setup> {
  const database = sqliteDatabase();
  const ports = testPorts(database);
  const { group, owner: first, partner: second } = await partnerGroup(ports);
  const opportunity = await importedSampleLot(ports, first, group.id);
  return { database, first, group, opportunity, ports, second };
}

function rowOf(
  database: Database,
  query: string,
  ...values: ReadonlyArray<string>
): Promise<Row | null> {
  return database
    .prepare(query)
    .bind(...values)
    .first();
}

test('keeps a removed debt as a deleted row with who removed it and when', async () => {
  const { database, first, opportunity, ports } = await setup();
  const debt = sampleDebt({ kind: DebtKind.CONDOMINIUM, year: null });
  const stored = await recordDebt(ports, first, opportunity.id, debt);
  await removeDebt(ports, first, opportunity.id, stored.id);
  await expect(ports.debts.forOpportunity(opportunity.id)).resolves.toStrictEqual([]);
  const row = await rowOf(database, 'SELECT * FROM debts WHERE id = ?', stored.id);
  expect(row).toMatchObject({
    created_by: first.id,
    description: debt.description,
    is_deleted: 1,
    updated_by: first.id,
  });
  expect(Date.parse(String(row?.updated_at))).toBeGreaterThan(Date.parse(String(row?.created_at)));
});

test('brings a removed member back to the group with a new place in line', async () => {
  const { database, first, group, ports, second } = await setup();
  await removeMember(ports, first, group.id, second.id);
  const without = await showGroup(ports, first, group.id);
  expect(without.members.map((member) => member.id)).toStrictEqual([first.id]);
  await expect(
    rowOf(
      database,
      'SELECT is_deleted, updated_by FROM memberships WHERE group_id = ? AND person_id = ?',
      group.id,
      second.id,
    ),
  ).resolves.toStrictEqual({ is_deleted: 1, updated_by: first.id });
  const invitation = await inviteMember(ports, first, group.id, second.email);
  await acceptInvitation(ports, second, invitation.id);
  const back = await showGroup(ports, first, group.id);
  expect(back.members.map((member) => member.id)).toStrictEqual([first.id, second.id]);
  await expect(
    rowOf(
      database,
      'SELECT is_deleted, join_order FROM memberships WHERE group_id = ? AND person_id = ?',
      group.id,
      second.id,
    ),
  ).resolves.toStrictEqual({ is_deleted: 0, join_order: 3 });
});

test('brings a removed deal member back on the same row when they join again', async () => {
  const { database, opportunity, ports, second } = await setup();
  await joinDeal(ports, second, opportunity.id);
  await database
    .prepare('UPDATE deal_members SET is_deleted = 1 WHERE opportunity_id = ? AND person_id = ?')
    .bind(opportunity.id, second.id)
    .run();
  await expect(ports.deals.members(opportunity.id)).resolves.toStrictEqual([]);
  await joinDeal(ports, second, opportunity.id);
  const members = await ports.deals.members(opportunity.id);
  expect(members.map((member) => member.personId)).toStrictEqual([second.id]);
  await expect(
    rowOf(
      database,
      'SELECT COUNT(*) AS count FROM deal_members WHERE opportunity_id = ?',
      opportunity.id,
    ),
  ).resolves.toStrictEqual({ count: 1 });
});

type Setup = {
  database: Database;
  first: Person;
  group: PurchaseGroup;
  opportunity: Opportunity;
  ports: Ports;
  second: Person;
};
