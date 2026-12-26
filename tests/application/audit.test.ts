import { expect, test } from 'vitest';
import type { Database, Row } from '#source/adapters/database/database';
import type { Ports } from '#source/application/ports';
import type { Opportunity, Person, PurchaseGroup } from '#source/application/stored-records';
import { costTemplate } from '#source/application/cost-template';
import { joinDeal, setDealTerms, setShareMode } from '#source/application/deal';
import { recordDebt, removeDebt } from '#source/application/debts';
import { answerChecklistItem, recordReview } from '#source/application/diligence';
import { acceptInvitation, inviteMember } from '#source/application/invitations';
import { notifications } from '#source/application/notifications';
import { removeMember, saveDecisionRule, showGroup, signIn } from '#source/application/people';
import { ActivityKind } from '#source/domain/activity';
import { DebtKind } from '#source/domain/debt';
import { DecisionRule, DecisionSubject } from '#source/domain/decision';
import { ChecklistAnswerStatus, ChecklistItem } from '#source/domain/diligence';
import { PurchaseStructure, ShareMode } from '#source/domain/group';
import { referenceDeal } from '#tests/support/deal-setup';
import { importedSampleLot, partnerGroup } from '#tests/support/lot-setup';
import { testPorts } from '#tests/support/ports';
import { sampleDebt } from '#tests/support/sample-debt';
import { lawyerReview } from '#tests/support/sample-review';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const FEED_LENGTH = 100;

test('records who changed each part of a lot and keeps what a member removed', async () => {
  const { first, opportunity, ports, third } = await referenceDeal();
  await answerChecklistItem(ports, first, opportunity.id, {
    answerStatus: ChecklistAnswerStatus.CONCERN,
    item: ChecklistItem.OCCUPANCY,
    note: 'Occupied by the former owner',
    source: 'Auction notice',
  });
  await recordReview(ports, first, opportunity.id, lawyerReview());
  const debt = sampleDebt();
  const stored = await recordDebt(ports, first, opportunity.id, debt);
  await removeDebt(ports, first, opportunity.id, stored.id);
  await setShareMode(ports, first, opportunity.id, ShareMode.PROPORTIONAL);
  await setDealTerms(ports, first, opportunity.id, {
    exitRule: 'Agreed with the lawyer',
    purchaseStructure: PurchaseStructure.COMPANY,
  });
  const activities = await ports.activities.forOpportunity(opportunity.id);
  const kinds = new Set(activities.map((activity) => activity.kind));
  expect(
    [
      ActivityKind.CHECKLIST_ANSWERED,
      ActivityKind.COST_LINE_REMOVED,
      ActivityKind.COST_LINE_SAVED,
      ActivityKind.DEAL_CHANGED,
      ActivityKind.DEBT_RECORDED,
      ActivityKind.DEBT_REMOVED,
      ActivityKind.REVIEW_RECORDED,
      ActivityKind.SCENARIO_CHANGED,
    ].filter((kind) => !kinds.has(kind)),
  ).toStrictEqual([]);
  expect(activities.find((activity) => activity.kind === ActivityKind.DEBT_REMOVED)).toMatchObject({
    createdBy: first.id,
    detail: { source: debt.source, totalInCents: debt.principalInCents, year: debt.year },
    isAutomatic: false,
  });
  expect(
    activities.find((activity) => activity.kind === ActivityKind.COST_LINE_REMOVED)?.detail,
  ).toMatchObject({ evidence: 'missing', label: costTemplate().at(-1)?.label });
  const { entries } = await notifications(ports, third);
  expect(entries.map((entry) => entry.activity.kind)).not.toContain(ActivityKind.DEBT_REMOVED);
});

test('records each change of the group settings in the feed', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.EVERYONE,
    subject: DecisionSubject.TRIAGE,
  });
  const fourth = await signIn(ports, 'fourth@example.test');
  const invitation = await inviteMember(ports, first, opportunity.groupId, fourth.email);
  await acceptInvitation(ports, fourth, invitation.id);
  const settings = await ports.activities.feed(
    opportunity.groupId,
    [ActivityKind.SETTINGS_CHANGED],
    FEED_LENGTH,
  );
  expect(settings.map((activity) => activity.detail)).toStrictEqual([
    { part: 'member', person: fourth.displayName },
    { part: 'invitation', person: fourth.email },
    { part: 'rule', rule: DecisionRule.EVERYONE, subject: DecisionSubject.TRIAGE },
  ]);
});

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
