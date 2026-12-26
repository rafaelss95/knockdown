import { expect, test } from 'vitest';
import { costTemplate } from '#source/application/cost-template';
import { setDealTerms, setShareMode } from '#source/application/deal';
import { recordDebt, removeDebt } from '#source/application/debts';
import { answerChecklistItem, recordReview } from '#source/application/diligence';
import { acceptInvitation, inviteMember } from '#source/application/invitations';
import { notifications } from '#source/application/notifications';
import { saveDecisionRule, signIn } from '#source/application/people';
import { ActivityKind } from '#source/domain/activity';
import { DecisionRule, DecisionSubject } from '#source/domain/decision';
import { ChecklistAnswerStatus, ChecklistItem } from '#source/domain/diligence';
import { PurchaseStructure, ShareMode } from '#source/domain/group';
import { referenceDeal } from '#tests/support/deal-setup';
import { sampleDebt } from '#tests/support/sample-debt';
import { lawyerReview } from '#tests/support/sample-review';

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
