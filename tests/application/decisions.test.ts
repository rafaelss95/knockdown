import { expect, test } from 'vitest';
import { changeBidProgressStatus, recordBid, undoBid } from '#source/application/bids';
import { listOpportunities, updateDocuments } from '#source/application/opportunities';
import { ruleFor, saveDecisionRule } from '#source/application/people';
import { runDailyJob } from '#source/application/pipeline-automation';
import { saveSaleTerms } from '#source/application/sale-terms';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { castVote } from '#source/application/votes';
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
import { PipelineColumn } from '#source/domain/pipeline';
import { emptySaleTerms } from '#source/domain/sale-terms';
import { referenceDeal } from '#tests/support/deal-setup';

const AUCTION_DATE = '2027-01-15';
const NOTICE_LINK = 'https://example.test/notice.pdf';
const RECORD_LINK = 'https://example.test/record.pdf';
const POCKET_LIMIT_IN_CENTS = 5_642_589;
const RECENT_ACTIVITY_COUNT = 50;
const AUTOMATIC_MOVE_COUNT = 5;

test('walks a lot from triage to won with automatic moves', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second, third] = people;
  if (first == null || second == null || third == null) {
    return;
  }
  const open = await castVote(ports, first, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
  expect(open.tally).toEqual({
    outcome: DecisionOutcome.OPEN,
    pendingPersonIds: [second.id, third.id],
  });
  const approved = await castVote(
    ports,
    second,
    opportunity.id,
    DecisionSubject.TRIAGE,
    VoteChoice.FOR,
  );
  expect(approved.opportunity.pipelineColumn).toBe(PipelineColumn.IN_ANALYSIS);
  const documented = await updateDocuments(ports, first, opportunity.id, {
    noticeLink: NOTICE_LINK,
    propertyRecordLink: RECORD_LINK,
    sourceLink: '',
  });
  expect(documented.pipelineColumn).toBe(PipelineColumn.DILIGENCE);
  await saveSaleTerms(ports, first, opportunity.id, {
    ...emptySaleTerms(),
    stages: [{ minimumPriceInCents: null, startsAt: '10:00', startsOn: AUCTION_DATE }],
  });
  for (const person of people) {
    await castVote(ports, person, opportunity.id, DecisionSubject.ENTER_AUCTION, VoteChoice.FOR);
  }
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    pipelineColumn: PipelineColumn.READY_TO_BID,
  });
  const recorded = await recordBid(
    ports,
    first,
    opportunity.id,
    POCKET_LIMIT_IN_CENTS + 1,
    BidProgressStatus.PLACED,
  );
  expect(recorded.isAboveCeiling).toBe(true);
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    pipelineColumn: PipelineColumn.BID_PLACED,
  });
  await expect(showLot(ports, first, opportunity.id, null)).resolves.toMatchObject({
    afterAuction: null,
  });
  await changeBidProgressStatus(
    ports,
    first,
    opportunity.id,
    recorded.bid.id,
    BidProgressStatus.WON,
  );
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    pipelineColumn: PipelineColumn.WON,
  });
  const won = await showLot(ports, first, opportunity.id, null);
  expect(won.afterAuction?.map((entry) => entry.step)).toContain(AfterAuctionStep.PAY_BID);
  const activities = await ports.activities.recent(opportunity.groupId, RECENT_ACTIVITY_COUNT);
  expect(activities.filter((activity) => activity.kind === ActivityKind.CARD_MOVED)).toHaveLength(
    AUTOMATIC_MOVE_COUNT,
  );
});

test('rejects a lot when most people discard it', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second] = people;
  if (first == null || second == null) {
    return;
  }
  await castVote(ports, first, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.AGAINST);
  const result = await castVote(
    ports,
    second,
    opportunity.id,
    DecisionSubject.TRIAGE,
    VoteChoice.AGAINST,
  );
  expect(result.opportunity.pipelineColumn).toBe(PipelineColumn.DISCARDED);
});

test('records, refuses, and undoes bids', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second] = people;
  if (first == null || second == null) {
    return;
  }
  const planned = await recordBid(
    ports,
    first,
    opportunity.id,
    POCKET_LIMIT_IN_CENTS,
    BidProgressStatus.PLANNED,
  );
  expect(planned).toMatchObject({
    bid: { ceilingInCents: POCKET_LIMIT_IN_CENTS },
    isAboveCeiling: false,
  });
  await expect(
    recordBid(ports, first, opportunity.id, 0, BidProgressStatus.PLANNED),
  ).rejects.toThrow(ValidationError);
  await expect(recordBid(ports, first, opportunity.id, 1, BidProgressStatus.WON)).rejects.toThrow(
    ValidationError,
  );
  await expect(
    changeBidProgressStatus(ports, first, opportunity.id, planned.bid.id, BidProgressStatus.WON),
  ).rejects.toThrow(ValidationError);
  await expect(undoBid(ports, second, opportunity.id, planned.bid.id)).rejects.toThrow(
    ValidationError,
  );
  await undoBid(ports, first, opportunity.id, planned.bid.id);
  await expect(ports.bids.forOpportunity(opportunity.id)).resolves.toEqual([]);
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
  await expect(runDailyJob(ports)).resolves.toBe(1);
  await expect(ports.opportunities.find(opportunity.id)).resolves.toMatchObject({
    pipelineColumn: PipelineColumn.IN_ANALYSIS,
  });
  const [latest] = await ports.activities.recent(opportunity.groupId, 1);
  expect(latest).toMatchObject({
    detail: { checked: 1, criticalTasks: 3, moved: 1 },
    kind: ActivityKind.DAILY_RUN,
  });
});

test('follows a group rule that needs everyone in triage', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second] = people;
  if (first == null || second == null) {
    return;
  }
  await saveDecisionRule(ports, first, opportunity.groupId, {
    rule: DecisionRule.EVERYONE,
    subject: DecisionSubject.TRIAGE,
  });
  await castVote(ports, first, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
  const result = await castVote(
    ports,
    second,
    opportunity.id,
    DecisionSubject.TRIAGE,
    VoteChoice.FOR,
  );
  expect(result.tally.outcome).toBe(DecisionOutcome.OPEN);
  await expect(ruleFor(ports, opportunity.groupId, DecisionSubject.ENTER_AUCTION)).resolves.toBe(
    DecisionRule.EVERYONE,
  );
});

test('lists who voted and who has not voted yet while a decision is open', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second, third] = people;
  if (first == null || second == null || third == null) {
    return;
  }
  await castVote(ports, first, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
  const view = await showLot(ports, first, opportunity.id, null);
  expect(view.decisions).toEqual([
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
  expect(item?.waitingNames).toEqual([second.displayName, third.displayName]);
});
