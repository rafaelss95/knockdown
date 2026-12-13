import { expect, test } from 'vitest';
import { recordBid } from '#source/application/bids';
import { updateDealMember } from '#source/application/deal';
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

test('keeps an approved ceiling approved when the group changes the rule later', async () => {
  const { first, opportunity, people, ports, second } = await referenceDeal();
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.MAJORITY_OF_PEOPLE,
    subject: DecisionSubject.SET_CEILING,
  });
  await castVote(ports, first, opportunity.id, DecisionSubject.SET_CEILING, VoteChoice.FOR);
  await castVote(ports, second, opportunity.id, DecisionSubject.SET_CEILING, VoteChoice.FOR);
  const approved = await approvedCeiling(ports, opportunity, people);
  expect(approved?.amountInCents).toBe(GROUP_CEILING_IN_CENTS);
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.EVERYONE,
    subject: DecisionSubject.SET_CEILING,
  });
  await expect(approvedCeiling(ports, opportunity, people)).resolves.toEqual(approved);
  const view = await showLot(ports, first, opportunity.id, null);
  expect(
    view.decisions.find((decision) => decision.subject === DecisionSubject.SET_CEILING),
  ).toMatchObject({ outcome: DecisionOutcome.APPROVED, rule: DecisionRule.MAJORITY_OF_PEOPLE });
  const decisions = await groupDecisions(ports, opportunity.groupId, people);
  expect(decisions.at(0)).toMatchObject({
    outcome: DecisionOutcome.APPROVED,
    rule: DecisionRule.MAJORITY_OF_PEOPLE,
  });
});

test('freezes the group ceiling the members approved and judges bids against it', async () => {
  const { first, opportunity, people, ports, second, third } = await referenceDeal();
  const open = await castVote(
    ports,
    first,
    opportunity.id,
    DecisionSubject.SET_CEILING,
    VoteChoice.FOR,
  );
  expect(open.tally.outcome).toBe(DecisionOutcome.OPEN);
  await castVote(ports, second, opportunity.id, DecisionSubject.SET_CEILING, VoteChoice.FOR);
  await expect(approvedCeiling(ports, opportunity, people)).resolves.toBeNull();
  const approved = await castVote(
    ports,
    third,
    opportunity.id,
    DecisionSubject.SET_CEILING,
    VoteChoice.FOR,
  );
  expect(approved.tally.outcome).toBe(DecisionOutcome.APPROVED);
  const frozen = await approvedCeiling(ports, opportunity, people);
  expect(frozen?.amountInCents).toBe(GROUP_CEILING_IN_CENTS);
  const view = await showLot(ports, first, opportunity.id, null);
  expect(view.approvedCeiling).toEqual(frozen);
  expect(
    view.decisions.find((decision) => decision.subject === DecisionSubject.SET_CEILING),
  ).toMatchObject({ amountInCents: GROUP_CEILING_IN_CENTS, outcome: DecisionOutcome.APPROVED });
  await updateDealMember(ports, first, opportunity.id, {
    maximumContributionInCents: LARGER_CONTRIBUTION_IN_CENTS,
    personId: second.id,
    role: MemberRole.MEMBER,
    typedShareInBasisPoints: null,
  });
  const changed = await showLot(ports, first, opportunity.id, null);
  expect(changed.analysis.ceilingInCents).not.toBe(GROUP_CEILING_IN_CENTS);
  await castVote(ports, first, opportunity.id, DecisionSubject.SET_CEILING, VoteChoice.FOR);
  const reopened = await showLot(ports, first, opportunity.id, null);
  expect(reopened.approvedCeiling).toEqual(frozen);
  expect(
    reopened.decisions.find((decision) => decision.subject === DecisionSubject.SET_CEILING),
  ).toMatchObject({
    amountInCents: changed.analysis.ceilingInCents,
    outcome: DecisionOutcome.OPEN,
    waitingNames: ['second', 'third'],
  });
  const bid = await recordBid(
    ports,
    first,
    opportunity.id,
    ABOVE_CEILING_IN_CENTS,
    BidProgressStatus.PLANNED,
  );
  expect(bid).toMatchObject({
    bid: { ceilingInCents: GROUP_CEILING_IN_CENTS },
    isAboveCeiling: true,
  });
});

test('refuses a ceiling vote on a lot without a ceiling', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  const bare = await createOpportunity(
    ports,
    first,
    opportunity.groupId,
    sampleLot({ appraisalValueInCents: null, source: LotSource.MANUAL, sourceIdentifier: 'bare' }),
    { noticeLink: '', propertyRecordLink: '' },
  );
  await expect(
    castVote(ports, first, bare.id, DecisionSubject.SET_CEILING, VoteChoice.FOR),
  ).rejects.toEqual(new ValidationError([VoteProblem.CEILING_MISSING]));
  await expect(
    castVote(ports, first, bare.id, DecisionSubject.ENTER_AUCTION, VoteChoice.FOR),
  ).resolves.toBeDefined();
});

test('lists the latest decisions of the group across its lots', async () => {
  const { first, opportunity, people, ports } = await referenceDeal();
  await expect(groupDecisions(ports, opportunity.groupId, people)).resolves.toEqual([]);
  await castVote(ports, first, opportunity.id, DecisionSubject.ENTER_AUCTION, VoteChoice.FOR);
  for (const person of people) {
    await castVote(ports, person, opportunity.id, DecisionSubject.SET_CEILING, VoteChoice.FOR);
  }
  const decisions = await groupDecisions(ports, opportunity.groupId, people);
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
  await ports.opportunities.changeArchive({
    activities: [],
    archive: { archivedAt: ports.clock(), archivedBy: first.id },
    opportunityIds: [opportunity.id],
    stamp: { at: ports.clock(), by: first.id },
  });
  await expect(groupDecisions(ports, opportunity.groupId, people)).resolves.toEqual([]);
});
