import { expect, test } from 'vitest';
import { costTemplate } from '#source/application/cost-template';
import { setDealTerms, setShareMode } from '#source/application/deal';
import { recordDebt, removeDebt } from '#source/application/debts';
import { answerChecklistItem, recordReview } from '#source/application/diligence';
import { activityFeed } from '#source/application/funnel-moves';
import { acceptInvitation, inviteMember } from '#source/application/invitations';
import { saveDecisionRule, signIn } from '#source/application/people';
import { ActivityKind } from '#source/domain/activity';
import { DebtKind, DebtPayer, DebtPaymentStatus } from '#source/domain/debt';
import { DecisionRule, DecisionSubject } from '#source/domain/decision';
import { ChecklistItem, ChecklistAnswerStatus } from '#source/domain/diligence';
import { PurchaseStructure, ShareMode } from '#source/domain/group';
import { Profession } from '#source/domain/review';
import { referenceDeal } from '#tests/support/deal-setup';

const DEBT_IN_CENTS = 120_000;
const DEBT_YEAR = 2025;
const FEED_LENGTH = 100;

test('records who changed each part of a lot and keeps what a member removed', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await answerChecklistItem(ports, first, opportunity.id, {
    answerStatus: ChecklistAnswerStatus.CONCERN,
    item: ChecklistItem.OCCUPANCY,
    note: 'Occupied by the former owner',
    source: 'Auction notice',
  });
  await recordReview(ports, first, opportunity.id, {
    profession: Profession.LAWYER,
    professionalName: 'Ana Souza',
    registrationNumber: 'OAB/TO 1234',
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
    paymentStatus: DebtPaymentStatus.OPEN,
    principalInCents: DEBT_IN_CENTS,
    referenceDate: '2026-12-08',
    source: 'City hall portal',
    year: DEBT_YEAR,
  });
  await removeDebt(ports, first, opportunity.id, debt.id);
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
  const { first, opportunity, ports } = await referenceDeal();
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.EVERYONE,
    subject: DecisionSubject.TRIAGE,
  });
  const fourth = await signIn(ports, 'fourth@example.test');
  const invitation = await inviteMember(ports, first, opportunity.groupId, fourth.email);
  await acceptInvitation(ports, fourth, invitation.id);
  const feed = await activityFeed(ports, first, opportunity.groupId, FEED_LENGTH);
  const settings = feed.filter((entry) => entry.activity.kind === ActivityKind.SETTINGS_CHANGED);
  expect(settings.map((entry) => entry.activity.detail)).toEqual([
    { part: 'member', person: fourth.displayName },
    { part: 'invitation', person: fourth.email },
    { part: 'rule', rule: DecisionRule.EVERYONE, subject: DecisionSubject.TRIAGE },
  ]);
});
