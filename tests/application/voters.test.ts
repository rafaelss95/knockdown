import { expect, test, vi } from 'vitest';
import { changeBidProgressStatus, recordBid, undoBid } from '#source/application/bids';
import { setShareMode, updateDealMember } from '#source/application/deal';
import { runDailyJob } from '#source/application/funnel-automation';
import { listOpportunities, updateDocuments } from '#source/application/opportunities';
import { removeMember, ruleFor, saveDecisionRule } from '#source/application/people';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { castVote, decisionViews } from '#source/application/votes';
import { ActivityKind } from '#source/domain/activity';
import { AfterAuctionStep } from '#source/domain/after-auction';
import { BidProgressStatus } from '#source/domain/bid';
import {
  DecisionOutcome,
  DecisionRule,
  DecisionSubject,
  defaultRule,
  VoteChoice,
} from '#source/domain/decision';
import { FunnelColumn } from '#source/domain/funnel';
import { MemberRole, ShareMode } from '#source/domain/group';
import { referenceDeal, voteToEnterAuction } from '#tests/support/deal-setup';
import { recentActivities } from '#tests/support/recent-activities';
import { required } from '#tests/support/required';

const AUCTION_DATE = '2027-01-15';
const NOTICE_LINK = 'https://example.test/notice.pdf';
const RECORD_LINK = 'https://example.test/record.pdf';
const POCKET_LIMIT_IN_CENTS = 5_642_589;
const RECENT_ACTIVITY_COUNT = 50;
const BIDDER_SHARE_IN_BASIS_POINTS = 7000;
const MEMBER_SHARE_IN_BASIS_POINTS = 1500;
const TYPED_SHARES_IN_BASIS_POINTS = [
  BIDDER_SHARE_IN_BASIS_POINTS,
  MEMBER_SHARE_IN_BASIS_POINTS,
  MEMBER_SHARE_IN_BASIS_POINTS,
] as const;
const AUTOMATIC_MOVE_COUNT = 5;

test('walks a lot from triage to won with automatic moves', async () => {
  const { first, opportunity, people, ports, second } = await referenceDeal();
  const open = await castVote(ports, first, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  expect(open.funnelColumn).toBe(FunnelColumn.DISCOVERED);
  const approved = await castVote(ports, second, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  expect(approved.funnelColumn).toBe(FunnelColumn.IN_ANALYSIS);
  const documented = await updateDocuments(ports, first, opportunity.id, {
    noticeLink: NOTICE_LINK,
    propertyRecordLink: RECORD_LINK,
    sourceLink: '',
  });
  expect(documented.funnelColumn).toBe(FunnelColumn.DILIGENCE);
  await voteToEnterAuction({ auctionDate: AUCTION_DATE, opportunity, people, ports });
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.READY_TO_BID,
  });
  const recorded = await recordBid(ports, first, opportunity.id, {
    amountInCents: POCKET_LIMIT_IN_CENTS + 1,
    progressStatus: BidProgressStatus.PLACED,
  });
  expect(recorded.ceilingInCents).toBe(POCKET_LIMIT_IN_CENTS);
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.BID_PLACED,
  });
  await expect(showLot(ports, first, opportunity.id)).resolves.toMatchObject({
    afterAuction: null,
  });
  await changeBidProgressStatus(ports, first, opportunity.id, {
    bidId: recorded.id,
    progressStatus: BidProgressStatus.WON,
  });
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.WON,
  });
  const won = await showLot(ports, first, opportunity.id);
  expect(won.afterAuction?.map((entry) => entry.step)).toContain(AfterAuctionStep.PAY_BID);
  const activities = await recentActivities(ports, opportunity.groupId, RECENT_ACTIVITY_COUNT);
  expect(activities.filter((activity) => activity.kind === ActivityKind.CARD_MOVED)).toHaveLength(
    AUTOMATIC_MOVE_COUNT,
  );
});

test('rejects a lot when most people discard it', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  await castVote(ports, first, opportunity.id, {
    choice: VoteChoice.AGAINST,
    subject: DecisionSubject.TRIAGE,
  });
  const result = await castVote(ports, second, opportunity.id, {
    choice: VoteChoice.AGAINST,
    subject: DecisionSubject.TRIAGE,
  });
  expect(result.funnelColumn).toBe(FunnelColumn.DISCARDED);
});

test('records, refuses, and undoes bids', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  const planned = await recordBid(ports, first, opportunity.id, {
    amountInCents: POCKET_LIMIT_IN_CENTS,
    progressStatus: BidProgressStatus.PLANNED,
  });
  expect(planned.ceilingInCents).toBe(POCKET_LIMIT_IN_CENTS);
  await expect(
    recordBid(ports, first, opportunity.id, {
      amountInCents: 0,
      progressStatus: BidProgressStatus.PLANNED,
    }),
  ).rejects.toThrow(ValidationError);
  await expect(
    recordBid(ports, first, opportunity.id, {
      amountInCents: 1,
      progressStatus: BidProgressStatus.WON,
    }),
  ).rejects.toThrow(ValidationError);
  await expect(
    changeBidProgressStatus(ports, first, opportunity.id, {
      bidId: planned.id,
      progressStatus: BidProgressStatus.WON,
    }),
  ).rejects.toThrow(ValidationError);
  await expect(undoBid(ports, second, opportunity.id, planned.id)).rejects.toThrow(ValidationError);
  await undoBid(ports, first, opportunity.id, planned.id);
  await expect(ports.bids.forOpportunity(opportunity.id)).resolves.toStrictEqual([]);
});

test('settles every card in the daily job and logs the run', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  for (const person of people) {
    await ports.votes.add(opportunity.id, {
      amountInCents: null,
      choice: VoteChoice.FOR,
      createdAt: ports.clock(),
      personId: person.id,
      rule: defaultRule(DecisionSubject.TRIAGE),
      subject: DecisionSubject.TRIAGE,
    });
  }
  await expect(runDailyJob(ports)).resolves.toStrictEqual({ failures: [] });
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.IN_ANALYSIS,
  });
  const [latest] = await recentActivities(ports, opportunity.groupId, 1);
  expect(latest).toMatchObject({
    detail: { checked: 1, criticalTasks: 3, moved: 1 },
    kind: ActivityKind.DAILY_RUN,
  });
});

test('follows a group rule that needs everyone in triage', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.EVERYONE,
    subject: DecisionSubject.TRIAGE,
  });
  await castVote(ports, first, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  const result = await castVote(ports, second, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  expect(result.funnelColumn).toBe(FunnelColumn.DISCOVERED);
  await expect(ruleFor(ports, opportunity.groupId, DecisionSubject.ENTER_AUCTION)).resolves.toBe(
    DecisionRule.EVERYONE,
  );
});

test('weighs a majority of shares by the shares of the deal, not by heads', async () => {
  const { first, opportunity, people, ports } = await referenceDeal();
  await setShareMode(ports, first, opportunity.id, ShareMode.TYPED);
  for (const [index, person] of people.entries()) {
    await updateDealMember(ports, person, opportunity.id, {
      maximumContributionInCents: null,
      personId: person.id,
      role: roleAt(index),
      typedShareInBasisPoints: required(TYPED_SHARES_IN_BASIS_POINTS[index]),
    });
  }
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.MAJORITY_OF_SHARES,
    subject: DecisionSubject.TRIAGE,
  });
  const result = await castVote(ports, first, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  expect(result.funnelColumn).toBe(FunnelColumn.IN_ANALYSIS);
});

test('lists who voted and who has not voted yet while a decision is open', async () => {
  const { first, opportunity, ports, second, third } = await referenceDeal();
  await castVote(ports, first, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  const view = await showLot(ports, first, opportunity.id);
  expect(view.decisions).toStrictEqual([
    {
      againstNames: [],
      amountInCents: null,
      forNames: [first.displayName],
      outcome: DecisionOutcome.OPEN,
      rule: defaultRule(DecisionSubject.TRIAGE),
      subject: DecisionSubject.TRIAGE,
      waitingNames: [second.displayName, third.displayName],
    },
    {
      againstNames: [],
      amountInCents: null,
      forNames: [],
      outcome: DecisionOutcome.OPEN,
      rule: defaultRule(DecisionSubject.ENTER_AUCTION),
      subject: DecisionSubject.ENTER_AUCTION,
      waitingNames: [first.displayName, second.displayName, third.displayName],
    },
    {
      againstNames: [],
      amountInCents: null,
      forNames: [],
      outcome: DecisionOutcome.OPEN,
      rule: defaultRule(DecisionSubject.SET_CEILING),
      subject: DecisionSubject.SET_CEILING,
      waitingNames: [first.displayName, second.displayName, third.displayName],
    },
  ]);
  const [item] = await listOpportunities(ports, second, opportunity.groupId);
  expect(item?.triage.pendingPersonIds).toStrictEqual([second.id, third.id]);
});

test('reads the rules of the group once for all the decisions of a lot', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.MAJORITY_OF_SHARES,
    subject: DecisionSubject.ENTER_AUCTION,
  });
  const rules = vi.fn<typeof ports.groups.rules>(ports.groups.rules);
  const countedPorts = { ...ports, groups: { ...ports.groups, rules } };
  const views = await decisionViews(countedPorts, opportunity);
  expect(views.map((view) => [view.subject, view.rule])).toStrictEqual([
    [DecisionSubject.TRIAGE, defaultRule(DecisionSubject.TRIAGE)],
    [DecisionSubject.ENTER_AUCTION, DecisionRule.MAJORITY_OF_SHARES],
    [DecisionSubject.SET_CEILING, defaultRule(DecisionSubject.SET_CEILING)],
  ]);
  expect(rules).toHaveBeenCalledOnce();
});

test('keeps the name of a member who voted and was removed later', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  await castVote(ports, second, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  await removeMember(ports, first, opportunity.groupId, second.id);
  const lot = await showLot(ports, first, opportunity.id);
  const triage = lot.decisions.find((decision) => decision.subject === DecisionSubject.TRIAGE);
  expect(triage?.forNames).toStrictEqual([second.displayName]);
});

function roleAt(index: number): MemberRole {
  return index === 0 ? MemberRole.BIDDER : MemberRole.MEMBER;
}
