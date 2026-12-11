import { expect, test } from 'vitest';
import { costTemplate } from '#source/application/cost-template.ts';
import { leaveDeal, setDealTerms, setShareMode } from '#source/application/deal.ts';
import { recordDebt, removeDebt } from '#source/application/debts.ts';
import { answerChecklistItem, recordReview } from '#source/application/diligence.ts';
import { addGroupMember, saveDecisionRule } from '#source/application/people.ts';
import { activityFeed } from '#source/application/pipeline-moves.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { DebtKind, DebtPayer, DebtStatus } from '#source/domain/debt.ts';
import { DecisionRule, DecisionSubject } from '#source/domain/decision.ts';
import { ChecklistItem, ChecklistStatus } from '#source/domain/diligence.ts';
import { PurchaseStructure, ShareMode } from '#source/domain/group.ts';
import { Profession } from '#source/domain/review.ts';
import { referenceDeal } from '#tests/support/deal-setup.ts';

const DEBT_IN_CENTS = 120_000;
const DEBT_YEAR = 2025;
const FEED_LENGTH = 100;

test('records who changed each part of a lot and keeps what a member removed', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, , third] = people;
  if (first == null || third == null) {
    return;
  }
  await answerChecklistItem(ports, first, opportunity.id, {
    item: ChecklistItem.OCCUPANCY,
    note: 'Occupied by the former owner',
    source: 'Auction notice',
    status: ChecklistStatus.CONCERN,
  });
  await recordReview(ports, first, opportunity.id, {
    profession: Profession.LAWYER,
    professionalName: 'Ana Souza',
    registrationNumber: 'OAB/SE 1234',
    reviewedOn: '2026-12-08',
    scope: 'Read the notice.',
    subjects: [ChecklistItem.LIENS],
  });
  const debt = await recordDebt(ports, first, opportunity.id, {
    description: 'Unpaid tax',
    fineInCents: 0,
    interestInCents: 0,
    kind: DebtKind.MUNICIPAL_PROPERTY_TAX,
    payer: DebtPayer.BUYER,
    principalInCents: DEBT_IN_CENTS,
    referenceDate: '2026-12-08',
    source: 'City hall portal',
    status: DebtStatus.OPEN,
    year: DEBT_YEAR,
  });
  await removeDebt(ports, first, opportunity.id, debt.id);
  await setShareMode(ports, first, opportunity.id, ShareMode.PROPORTIONAL);
  await setDealTerms(ports, first, opportunity.id, {
    exitRule: 'Agreed with the lawyer',
    purchaseStructure: PurchaseStructure.COMPANY,
  });
  await leaveDeal(ports, first, opportunity.id, third.id);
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
  ).toEqual([]);
  expect(activities.find((activity) => activity.kind === ActivityKind.DEBT_REMOVED)).toMatchObject({
    createdBy: first.id,
    detail: { source: 'City hall portal', totalInCents: DEBT_IN_CENTS, year: DEBT_YEAR },
    isAutomatic: false,
  });
  expect(
    activities.find((activity) => activity.kind === ActivityKind.COST_LINE_REMOVED)?.detail,
  ).toMatchObject({ evidence: 'missing', label: costTemplate().at(-1)?.label });
  const feed = await activityFeed(ports, first, opportunity.groupId, FEED_LENGTH);
  expect(feed.map((entry) => entry.activity.kind)).not.toContain(ActivityKind.DEBT_REMOVED);
});

test('records each change of the group settings in the feed', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.EVERYONE,
    subject: DecisionSubject.TRIAGE,
  });
  await addGroupMember(ports, first, opportunity.groupId, 'fourth@example.test');
  await addGroupMember(ports, first, opportunity.groupId, 'fourth@example.test');
  const feed = await activityFeed(ports, first, opportunity.groupId, FEED_LENGTH);
  const settings = feed.filter((entry) => entry.activity.kind === ActivityKind.SETTINGS_CHANGED);
  expect(settings.map((entry) => entry.activity.detail)).toEqual([
    { part: 'member', person: 'fourth' },
    { part: 'rule', rule: DecisionRule.EVERYONE, subject: DecisionSubject.TRIAGE },
  ]);
});
