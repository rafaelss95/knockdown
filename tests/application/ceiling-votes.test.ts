import { expect, test } from 'vitest';
import { recordBid } from '#source/application/bids.ts';
import { updateDealMember } from '#source/application/deal.ts';
import { createOpportunity } from '#source/application/opportunities.ts';
import { showLot } from '#source/application/scenario-editing.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { approvedCeiling, castVote, groupDecisions } from '#source/application/votes.ts';
import { BidStatus } from '#source/domain/bid.ts';
import {
  DecisionOutcome,
  DecisionSubject,
  VoteChoice,
  VoteProblem,
} from '#source/domain/decision.ts';
import { MemberRole } from '#source/domain/group.ts';
import { LotSource } from '#source/domain/lot.ts';
import { referenceDeal } from '#tests/support/deal-setup.ts';
import { sampleLot } from '#tests/support/ports.ts';

const GROUP_CEILING_IN_CENTS = 5_642_589;
const LARGER_CONTRIBUTION_IN_CENTS = 6_000_000;
const ABOVE_CEILING_IN_CENTS = 5_700_000;

test('freezes the group ceiling the members approved and judges bids against it', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second, third] = people;
  if (first == null || second == null || third == null) {
    throw new RangeError('the deal needs three people');
  }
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
    BidStatus.PLANNED,
  );
  expect(bid).toMatchObject({
    bid: { ceilingInCents: GROUP_CEILING_IN_CENTS },
    isAboveCeiling: true,
  });
});

test('refuses a ceiling vote on a lot without a ceiling', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    throw new RangeError('the deal needs a person');
  }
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
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second, third] = people;
  if (first == null || second == null || third == null) {
    throw new RangeError('the deal needs three people');
  }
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
    updatedAt: ports.clock(),
  });
  await expect(groupDecisions(ports, opportunity.groupId, people)).resolves.toEqual([]);
});
