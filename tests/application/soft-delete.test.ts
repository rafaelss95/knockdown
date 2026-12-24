import { expect, test } from 'vitest';
import type { Database, Row } from '#source/adapters/database/database';
import type { Opportunity, Person, Ports, PurchaseGroup } from '#source/application/ports';
import { joinDeal } from '#source/application/deal';
import { recordDebt, removeDebt } from '#source/application/debts';
import { acceptInvitation, inviteMember } from '#source/application/invitations';
import { removeMember, showGroup } from '#source/application/people';
import { DebtKind, DebtPayer, DebtPaymentStatus } from '#source/domain/debt';
import { fakeDescription } from '#tests/support/fake';
import { importedSampleLot } from '#tests/support/lot-setup';
import { groupWithPeople, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const PRINCIPAL_IN_CENTS = 50_000;

async function setup(): Promise<Setup> {
  const database = sqliteDatabase();
  const ports = testPorts(database);
  const { group, people } = await groupWithPeople(ports, [
    'first@example.test',
    'second@example.test',
  ]);
  const [first, second] = people;
  if (first == null || second == null) {
    throw new RangeError('the test needs two people');
  }
  const opportunity = await importedSampleLot(ports, first, group.id);
  return { database, first, group, opportunity, ports, second };
}

async function rowOf(
  database: Database,
  query: string,
  ...values: readonly string[]
): Promise<Row | null> {
  return database
    .prepare(query)
    .bind(...values)
    .first();
}

test('keeps a removed debt as a deleted row with who removed it and when', async () => {
  const { database, first, opportunity, ports } = await setup();
  const description = fakeDescription();
  const stored = await recordDebt(ports, first, opportunity.id, {
    description,
    fineInCents: 0,
    interestInCents: 0,
    kind: DebtKind.CONDOMINIUM,
    payer: DebtPayer.BUYER,
    paymentStatus: DebtPaymentStatus.OPEN,
    principalInCents: PRINCIPAL_IN_CENTS,
    referenceDate: '2026-12-08',
    source: 'Condominium office',
    year: null,
  });
  await removeDebt(ports, first, opportunity.id, stored.id);
  await expect(ports.debts.forOpportunity(opportunity.id)).resolves.toEqual([]);
  const row = await rowOf(database, 'SELECT * FROM debts WHERE id = ?', stored.id);
  expect(row).toMatchObject({
    created_by: first.id,
    description,
    is_deleted: 1,
    updated_by: first.id,
  });
  expect(Date.parse(String(row?.updated_at))).toBeGreaterThan(Date.parse(String(row?.created_at)));
});

test('brings a removed member back to the group with a new place in line', async () => {
  const { database, first, group, ports, second } = await setup();
  await removeMember(ports, first, group.id, second.id);
  const without = await showGroup(ports, first, group.id);
  expect(without.members.map((member) => member.id)).toEqual([first.id]);
  await expect(
    rowOf(
      database,
      'SELECT is_deleted, updated_by FROM memberships WHERE group_id = ? AND person_id = ?',
      group.id,
      second.id,
    ),
  ).resolves.toEqual({ is_deleted: 1, updated_by: first.id });
  const invitation = await inviteMember(ports, first, group.id, second.email);
  await acceptInvitation(ports, second, invitation.id);
  const back = await showGroup(ports, first, group.id);
  expect(back.members.map((member) => member.id)).toEqual([first.id, second.id]);
  await expect(
    rowOf(
      database,
      'SELECT is_deleted, join_order FROM memberships WHERE group_id = ? AND person_id = ?',
      group.id,
      second.id,
    ),
  ).resolves.toEqual({ is_deleted: 0, join_order: 3 });
});

test('brings a removed deal member back on the same row when they join again', async () => {
  const { database, opportunity, ports, second } = await setup();
  await joinDeal(ports, second, opportunity.id);
  await database
    .prepare('UPDATE deal_members SET is_deleted = 1 WHERE opportunity_id = ? AND person_id = ?')
    .bind(opportunity.id, second.id)
    .run();
  await expect(ports.deals.members(opportunity.id)).resolves.toEqual([]);
  await joinDeal(ports, second, opportunity.id);
  const members = await ports.deals.members(opportunity.id);
  expect(members.map((member) => member.personId)).toEqual([second.id]);
  await expect(
    rowOf(
      database,
      'SELECT COUNT(*) AS count FROM deal_members WHERE opportunity_id = ?',
      opportunity.id,
    ),
  ).resolves.toEqual({ count: 1 });
});

type Setup = {
  database: Database;
  first: Person;
  group: PurchaseGroup;
  opportunity: Opportunity;
  ports: Ports;
  second: Person;
};
