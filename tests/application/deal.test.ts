import { expect, test } from 'vitest';
import {
  addDealMember,
  joinDeal,
  leaveDeal,
  setDealTerms,
  setShareMode,
  updateDealMember,
} from '#source/application/deal';
import { answerChecklistItem, recordReview } from '#source/application/diligence';
import { simulateGroup } from '#source/application/group-simulation';
import { recordLotField } from '#source/application/lot-fields';
import { signIn } from '#source/application/people';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { ChecklistItem, ChecklistAnswerStatus, SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import {
  GroupSettingsProblem,
  MemberRole,
  PurchaseStructure,
  ShareMode,
} from '#source/domain/group';
import { LotField } from '#source/domain/lot';
import { DealAssumption, Profession, ReviewProblem } from '#source/domain/review';
import { TaskEffect, TaskKind } from '#source/domain/tasks';
import { referenceDeal } from '#tests/support/deal-setup';
import {
  FIRST_CONTRIBUTION_IN_CENTS,
  SECOND_CONTRIBUTION_IN_CENTS,
  THIRD_CONTRIBUTION_IN_CENTS,
} from '#tests/support/reference-example';

const PARTNER_CONTRIBUTION_IN_CENTS = 2_500_000;
const PROPORTIONAL_CEILING_IN_CENTS = 8_642_589;
const POCKET_CEILING_IN_CENTS = 9_000_000;
const PROPORTIONAL_POCKET_CEILING_IN_CENTS = 12_000_000;
const POCKET_BID_LIMIT_IN_CENTS = 5_642_589;
const WHOLE_SHARE_IN_BASIS_POINTS = 10_000;

test('keeps one bidder and lets the group switch the share mode', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  await joinDeal(ports, first, opportunity.id);
  await updateDealMember(ports, first, opportunity.id, {
    maximumContributionInCents: null,
    personId: second.id,
    role: MemberRole.BIDDER,
    typedShareInBasisPoints: null,
  });
  const members = await ports.deals.members(opportunity.id);
  expect(members.map((member) => member.role)).toEqual([
    MemberRole.MEMBER,
    MemberRole.BIDDER,
    MemberRole.MEMBER,
  ]);
  const updated = await setShareMode(ports, first, opportunity.id, ShareMode.PROPORTIONAL);
  expect(updated.shareMode).toBe(ShareMode.PROPORTIONAL);
});

test('lets a partner change only their own contribution and share, never a role or another person', async () => {
  const { first, opportunity, ports, second, third } = await referenceDeal();
  const own = {
    maximumContributionInCents: PARTNER_CONTRIBUTION_IN_CENTS,
    personId: second.id,
    role: MemberRole.MEMBER,
    typedShareInBasisPoints: null,
  };
  await updateDealMember(ports, second, opportunity.id, own);
  const refused = [
    updateDealMember(ports, second, opportunity.id, { ...own, personId: third.id }),
    updateDealMember(ports, second, opportunity.id, { ...own, role: MemberRole.BIDDER }),
    setShareMode(ports, second, opportunity.id, ShareMode.EQUAL),
    leaveDeal(ports, second, opportunity.id, third.id),
  ];
  await Promise.all(
    refused.map(async (attempt) =>
      expect(attempt).rejects.toThrow(new ValidationError([GroupSettingsProblem.ADMIN_ONLY])),
    ),
  );
  const members = await ports.deals.members(opportunity.id);
  expect(members.map((member) => [member.personId, member.role])).toEqual([
    [first.id, MemberRole.BIDDER],
    [second.id, MemberRole.MEMBER],
    [third.id, MemberRole.MEMBER],
  ]);
  expect(members.find((member) => member.personId === second.id)?.maximumContributionInCents).toBe(
    PARTNER_CONTRIBUTION_IN_CENTS,
  );
  await leaveDeal(ports, second, opportunity.id, second.id);
  await expect(ports.deals.members(opportunity.id)).resolves.toHaveLength(members.length - 1);
});

test('plans with proportional shares once every contribution is known', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await setShareMode(ports, first, opportunity.id, ShareMode.PROPORTIONAL);
  const view = await showLot(ports, first, opportunity.id, null);
  expect(view.analysis.groupPlan?.groupBidCeilingInCents).toBe(PROPORTIONAL_CEILING_IN_CENTS);
});

test('adds only group members to a deal and removes them on request', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, , third] = people;
  if (first == null || third == null) {
    return;
  }
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(addDealMember(ports, first, opportunity.id, stranger.id)).rejects.toThrow(
    ValidationError,
  );
  await leaveDeal(ports, first, opportunity.id, third.id);
  await expect(ports.deals.members(opportunity.id)).resolves.toHaveLength(people.length - 1);
  await addDealMember(ports, first, opportunity.id, third.id);
  await expect(ports.deals.members(opportunity.id)).resolves.toHaveLength(people.length);
  await expect(
    updateDealMember(ports, first, opportunity.id, {
      maximumContributionInCents: -1,
      personId: third.id,
      role: MemberRole.MEMBER,
      typedShareInBasisPoints: null,
    }),
  ).rejects.toThrow(ValidationError);
  await expect(
    updateDealMember(ports, first, opportunity.id, {
      maximumContributionInCents: null,
      personId: third.id,
      role: MemberRole.MEMBER,
      typedShareInBasisPoints: WHOLE_SHARE_IN_BASIS_POINTS + 1,
    }),
  ).rejects.toThrow(new ValidationError(['percentage']));
});

test('records the purchase structure and the exit rule and asks for them while missing', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  const before = await showLot(ports, first, opportunity.id, null);
  expect(before.analysis.tasks.map((task) => task.kind)).toContain(
    TaskKind.CHOOSE_PURCHASE_STRUCTURE,
  );
  const updated = await setDealTerms(ports, first, opportunity.id, {
    exitRule: ' The others buy the share at the paid amount ',
    purchaseStructure: PurchaseStructure.ALL_ON_RECORD,
  });
  expect(updated).toMatchObject({
    exitRule: 'The others buy the share at the paid amount',
    purchaseStructure: PurchaseStructure.ALL_ON_RECORD,
  });
  const after = await showLot(ports, first, opportunity.id, null);
  expect(after.analysis.tasks.map((task) => task.kind)).not.toContain(
    TaskKind.CHOOSE_PURCHASE_STRUCTURE,
  );
});

test('turns a checklist concern into a critical task until it is cleared', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await answerChecklistItem(ports, first, opportunity.id, {
    answerStatus: ChecklistAnswerStatus.CONCERN,
    item: ChecklistItem.LIENS,
    note: ' A lien from the bank ',
    source: 'Property record',
  });
  const concerned = await showLot(ports, first, opportunity.id, null);
  expect(concerned.analysis.tasks).toContainEqual({
    effects: [TaskEffect.READY_TO_BID],
    isCritical: true,
    kind: TaskKind.RESOLVE_CONCERN,
    subject: ChecklistItem.LIENS,
    suggestedPersonId: first.id,
  });
  expect(concerned.analysis.checklistAnswers).toEqual([
    {
      answerStatus: ChecklistAnswerStatus.CONCERN,
      item: ChecklistItem.LIENS,
      note: 'A lien from the bank',
      source: 'Property record',
    },
  ]);
  await answerChecklistItem(ports, first, opportunity.id, {
    answerStatus: ChecklistAnswerStatus.CLEAR,
    item: ChecklistItem.LIENS,
    note: 'Cleared by the lawyer',
    source: 'Lawyer review',
  });
  const cleared = await showLot(ports, first, opportunity.id, null);
  expect(cleared.analysis.tasks.map((task) => task.kind)).not.toContain(TaskKind.RESOLVE_CONCERN);
  await expect(
    answerChecklistItem(ports, first, opportunity.id, {
      answerStatus: ChecklistAnswerStatus.CLEAR,
      item: ChecklistItem.COURT_CASE,
      note: '',
      source: '',
    }),
  ).rejects.toThrow(ValidationError);
});

test('keeps the shared checklist answers and drops the others when the sale type changes', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  for (const item of [ChecklistItem.EVICTION_STEPS, ChecklistItem.LIENS]) {
    await answerChecklistItem(ports, first, opportunity.id, {
      answerStatus: ChecklistAnswerStatus.CONCERN,
      item,
      note: '',
      source: 'Property record',
    });
  }
  await recordLotField(ports, first, opportunity.id, LotField.SALE_TYPE, SaleType.JUDICIAL, {
    evidenceClass: EvidenceClass.CONFIRMED,
    source: 'Auction notice',
  });
  const judicial = await showLot(ports, first, opportunity.id, null);
  expect(judicial.analysis.checklistAnswers.map((answer) => answer.item)).toEqual([
    ChecklistItem.LIENS,
  ]);
  const concerns = judicial.analysis.tasks.filter((task) => task.kind === TaskKind.RESOLVE_CONCERN);
  expect(concerns.map((task) => task.subject)).toEqual([ChecklistItem.LIENS]);
});

test('asks for a professional review until a member records one for every subject', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  const before = await showLot(ports, first, opportunity.id, null);
  expect(before.analysis.tasks).toContainEqual({
    effects: [TaskEffect.EVIDENCE],
    isCritical: false,
    kind: TaskKind.REQUEST_REVIEW,
    subject: Profession.LAWYER,
    suggestedPersonId: first.id,
  });
  const stored = await recordReview(ports, first, opportunity.id, {
    profession: Profession.LAWYER,
    professionalName: ' Ana Souza ',
    registrationNumber: 'OAB/TO 1234',
    reviewedOn: '2026-12-08',
    scope: 'Read the notice and the property record.',
    subjects: [
      ChecklistItem.LIENS,
      ChecklistItem.EVICTION_STEPS,
      ChecklistItem.FORMER_OWNER_PREFERENCE,
      ChecklistItem.LIENS,
    ],
  });
  expect(stored).toMatchObject({
    authorName: first.displayName,
    review: {
      professionalName: 'Ana Souza',
      subjects: [
        ChecklistItem.LIENS,
        ChecklistItem.EVICTION_STEPS,
        ChecklistItem.FORMER_OWNER_PREFERENCE,
      ],
    },
  });
  const reviewed = await showLot(ports, first, opportunity.id, null);
  expect(reviewed.analysis.reviews).toEqual([stored]);
  expect(reviewed.analysis.uncoveredReviews).toEqual([]);
  expect(reviewed.analysis.tasks.map((task) => task.kind)).not.toContain(TaskKind.REQUEST_REVIEW);
  await setDealTerms(ports, first, opportunity.id, {
    exitRule: '',
    purchaseStructure: PurchaseStructure.COMPANY,
  });
  const structured = await showLot(ports, first, opportunity.id, null);
  expect(structured.analysis.uncoveredReviews).toEqual([DealAssumption.PURCHASE_STRUCTURE]);
  await expect(
    recordReview(ports, first, opportunity.id, {
      profession: Profession.ACCOUNTANT,
      professionalName: '',
      registrationNumber: 'CRC/TO 99',
      reviewedOn: '2026-12-08',
      scope: 'Structure',
      subjects: [DealAssumption.PURCHASE_STRUCTURE],
    }),
  ).rejects.toThrow(new ValidationError([ReviewProblem.PROFESSIONAL_NAME, ReviewProblem.SUBJECTS]));
});

test('simulates another share mode or member count and keeps the saved deal', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  const contributionsInCents = [
    FIRST_CONTRIBUTION_IN_CENTS,
    SECOND_CONTRIBUTION_IN_CENTS,
    THIRD_CONTRIBUTION_IN_CENTS,
  ];
  const equal = await simulateGroup(ports, first, opportunity.id, {
    contributionsInCents,
    shareMode: ShareMode.EQUAL,
    typedSharesInBasisPoints: [],
  });
  expect(equal.plan).toMatchObject({
    pocketBidLimitInCents: POCKET_BID_LIMIT_IN_CENTS,
    pocketCeilingInCents: POCKET_CEILING_IN_CENTS,
  });
  const proportional = await simulateGroup(ports, first, opportunity.id, {
    contributionsInCents,
    shareMode: ShareMode.PROPORTIONAL,
    typedSharesInBasisPoints: [],
  });
  expect(proportional.plan?.pocketCeilingInCents).toBe(PROPORTIONAL_POCKET_CEILING_IN_CENTS);
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    shareMode: ShareMode.EQUAL,
  });
  await expect(
    simulateGroup(ports, first, opportunity.id, {
      contributionsInCents: [],
      shareMode: ShareMode.EQUAL,
      typedSharesInBasisPoints: [],
    }),
  ).rejects.toThrow(ValidationError);
  await expect(
    simulateGroup(ports, first, opportunity.id, {
      contributionsInCents,
      shareMode: ShareMode.TYPED,
      typedSharesInBasisPoints: [WHOLE_SHARE_IN_BASIS_POINTS + 1, null, null],
    }),
  ).rejects.toThrow(new ValidationError(['percentage']));
});
