import { expect, test } from 'vitest';
import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import { recordBid } from '#source/application/bids';
import { updateDealMember } from '#source/application/deal';
import { archiveLots } from '#source/application/lot-archive';
import { createOpportunity } from '#source/application/opportunities';
import { saveDecisionRule } from '#source/application/people';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { approvedCeiling, castVote, groupDecisions } from '#source/application/votes';
import { BidProgressStatus } from '#source/domain/bid';
import {
  DecisionOutcome,
  DecisionRule,
  DecisionSubject,
  VoteChoice,
  VoteProblem,
} from '#source/domain/decision';
import { MemberRole } from '#source/domain/group';
import { LotSource } from '#source/domain/lot';
import { referenceDeal } from '#tests/support/deal-setup';
import { sampleLot } from '#tests/support/ports';

const GROUP_CEILING_IN_CENTS = 5_642_589;
const LARGER_CONTRIBUTION_IN_CENTS = 6_000_000;
const ABOVE_CEILING_IN_CENTS = 5_700_000;

async function approveCeiling(ports: Ports, person: Person, opportunityId: string): Promise<void> {
  await castVote(ports, person, opportunityId, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.SET_CEILING,
  });
}

test('keeps an approved ceiling approved when the group changes the rule later', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.MAJORITY_OF_PEOPLE,
    subject: DecisionSubject.SET_CEILING,
  });
  await approveCeiling(ports, first, opportunity.id);
  await approveCeiling(ports, second, opportunity.id);
  const approved = await approvedCeiling(ports, opportunity);
  expect(approved?.amountInCents).toBe(GROUP_CEILING_IN_CENTS);
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.EVERYONE,
    subject: DecisionSubject.SET_CEILING,
  });
  await expect(approvedCeiling(ports, opportunity)).resolves.toStrictEqual(approved);
  const view = await showLot(ports, first, opportunity.id);
  expect(
    view.decisions.find((decision) => decision.subject === DecisionSubject.SET_CEILING),
  ).toMatchObject({ outcome: DecisionOutcome.APPROVED, rule: DecisionRule.MAJORITY_OF_PEOPLE });
  const decisions = await groupDecisions(ports, opportunity.groupId);
  expect(decisions.at(0)).toMatchObject({
    outcome: DecisionOutcome.APPROVED,
    rule: DecisionRule.MAJORITY_OF_PEOPLE,
  });
});

test('freezes the group ceiling the members approved and judges bids against it', async () => {
  const { first, opportunity, ports, second, third } = await referenceDeal();
  await approveCeiling(ports, first, opportunity.id);
  await approveCeiling(ports, second, opportunity.id);
  await expect(approvedCeiling(ports, opportunity)).resolves.toBeNull();
  await approveCeiling(ports, third, opportunity.id);
  const frozen = await approvedCeiling(ports, opportunity);
  expect(frozen?.amountInCents).toBe(GROUP_CEILING_IN_CENTS);
  const view = await showLot(ports, first, opportunity.id);
  expect(view.approvedCeiling).toStrictEqual(frozen);
  expect(
    view.decisions.find((decision) => decision.subject === DecisionSubject.SET_CEILING),
  ).toMatchObject({ amountInCents: GROUP_CEILING_IN_CENTS, outcome: DecisionOutcome.APPROVED });
  await updateDealMember(ports, first, opportunity.id, {
    maximumContributionInCents: LARGER_CONTRIBUTION_IN_CENTS,
    personId: second.id,
    role: MemberRole.MEMBER,
    typedShareInBasisPoints: null,
  });
  const changed = await showLot(ports, first, opportunity.id);
  expect(changed.analysis.ceilingInCents).not.toBe(GROUP_CEILING_IN_CENTS);
  await approveCeiling(ports, first, opportunity.id);
  const reopened = await showLot(ports, first, opportunity.id);
  expect(reopened.approvedCeiling).toStrictEqual(frozen);
  expect(
    reopened.decisions.find((decision) => decision.subject === DecisionSubject.SET_CEILING),
  ).toMatchObject({
    amountInCents: changed.analysis.ceilingInCents,
    outcome: DecisionOutcome.OPEN,
    waitingNames: ['second', 'third'],
  });
  const bid = await recordBid(ports, first, opportunity.id, {
    amountInCents: ABOVE_CEILING_IN_CENTS,
    progressStatus: BidProgressStatus.PLANNED,
  });
  expect(bid.ceilingInCents).toBe(GROUP_CEILING_IN_CENTS);
});

test('refuses a ceiling vote on a lot without a ceiling', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  const bare = await createOpportunity(
    ports,
    first,
    opportunity.groupId,
    sampleLot({ appraisalValueInCents: null, source: LotSource.MANUAL, sourceIdentifier: 'bare' }),
  );
  await expect(
    castVote(ports, first, bare.id, {
      choice: VoteChoice.FOR,
      subject: DecisionSubject.SET_CEILING,
    }),
  ).rejects.toStrictEqual(new ValidationError([VoteProblem.CEILING_MISSING]));
  await expect(
    castVote(ports, first, bare.id, {
      choice: VoteChoice.FOR,
      subject: DecisionSubject.ENTER_AUCTION,
    }),
  ).resolves.toBeDefined();
});

test('lists the latest decisions of the group across its lots', async () => {
  const { first, opportunity, people, ports } = await referenceDeal();
  await expect(groupDecisions(ports, opportunity.groupId)).resolves.toStrictEqual([]);
  await castVote(ports, first, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.ENTER_AUCTION,
  });
  for (const person of people) {
    await castVote(ports, person, opportunity.id, {
      choice: VoteChoice.FOR,
      subject: DecisionSubject.SET_CEILING,
    });
  }
  const decisions = await groupDecisions(ports, opportunity.groupId);
  expect(decisions).toMatchObject([
    {
      amountInCents: GROUP_CEILING_IN_CENTS,
      forNames: ['first', 'second', 'third'],
      lotIdentifier: opportunity.lot.sourceIdentifier,
      opportunityId: opportunity.id,
      outcome: DecisionOutcome.APPROVED,
      subject: DecisionSubject.SET_CEILING,
    },
    {
      amountInCents: null,
      forNames: ['first'],
      outcome: DecisionOutcome.OPEN,
      subject: DecisionSubject.ENTER_AUCTION,
      waitingNames: ['second', 'third'],
    },
  ]);
  await archiveLots(ports, first, opportunity.groupId, [opportunity.id]);
  await expect(groupDecisions(ports, opportunity.groupId)).resolves.toStrictEqual([]);
});
