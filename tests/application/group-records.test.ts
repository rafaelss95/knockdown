import { expect, test } from 'vitest';
import type { LotRecords } from '#source/application/lot-records';
import type { Ports } from '#source/application/ports';
import type { Opportunity, Person } from '#source/application/stored-records';
import { analyzeOpportunity } from '#source/application/analysis';
import { groupBids, recordBid } from '#source/application/bids';
import { recordDebt } from '#source/application/debts';
import { answerChecklistItem, recordReview } from '#source/application/diligence';
import { runDailyJob } from '#source/application/funnel-automation';
import { recordLotField } from '#source/application/lot-fields';
import { lotRecords, lotRecordsOfGroup } from '#source/application/lot-records';
import { listOpportunities } from '#source/application/opportunities';
import { showLot } from '#source/application/scenario-editing';
import { settlingAnalysis } from '#source/application/settling-analysis';
import { castVote } from '#source/application/votes';
import { confirmedFieldCount } from '#source/client/lot-facts-text';
import { BidProgressStatus } from '#source/domain/bid';
import { DecisionSubject, VoteChoice } from '#source/domain/decision';
import { ChecklistItem, ChecklistAnswerStatus } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { LotField } from '#source/domain/lot';
import { queriesOf } from '#tests/support/counted-database';
import { countedGroup } from '#tests/support/counted-group';
import { referenceDeal } from '#tests/support/deal-setup';
import { importedLot, importLots } from '#tests/support/lot-setup';
import { sampleLot } from '#tests/support/ports';
import { required } from '#tests/support/required';
import { sampleDebt } from '#tests/support/sample-debt';
import { lawyerReview } from '#tests/support/sample-review';

const MEASURED_AREA_IN_SQUARE_DECIMETERS = 4300;
const PLANNED_BID_IN_CENTS = 5_000_000;
const FEW_LOT_COUNT = 2;
const MANY_LOT_COUNT = 7;

async function addRecords(ports: Ports, actor: Person, opportunity: Opportunity): Promise<void> {
  await answerChecklistItem(ports, actor, opportunity.id, {
    answerStatus: ChecklistAnswerStatus.CONCERN,
    item: ChecklistItem.MUNICIPAL_PROPERTY_TAX,
    note: 'Debt found on the portal',
    source: 'City hall portal',
  });
  await recordDebt(ports, actor, opportunity.id, sampleDebt());
  await recordReview(ports, actor, opportunity.id, lawyerReview());
  await recordLotField(ports, actor, opportunity.id, {
    evidence: { evidenceClass: EvidenceClass.CONFIRMED, source: 'Property record' },
    field: LotField.PRIVATE_AREA,
    value: MEASURED_AREA_IN_SQUARE_DECIMETERS,
  });
}

async function groupQueryCounts(lotCount: number): Promise<GroupQueryCounts> {
  const { counter, group, owner, ports } = await countedGroup(lotCount);
  for (const opportunity of await ports.opportunities.forGroup(group.id)) {
    await addRecords(ports, owner, opportunity);
    await castVote(ports, owner, opportunity.id, {
      choice: VoteChoice.FOR,
      subject: DecisionSubject.TRIAGE,
    });
    await recordBid(ports, owner, opportunity.id, {
      amountInCents: PLANNED_BID_IN_CENTS,
      progressStatus: BidProgressStatus.PLANNED,
    });
  }
  await runDailyJob(ports);
  return {
    bidsQueryCount: await queriesOf(counter, () => groupBids(ports, owner, group.id)),
    dailyJobQueryCount: await queriesOf(counter, () => runDailyJob(ports)),
    listQueryCount: await queriesOf(counter, () => listOpportunities(ports, owner, group.id)),
  };
}

test('settles every lot of a group read at once exactly as its page analyzes it', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  await addRecords(ports, first, opportunity);
  await importLots(ports, first, opportunity.groupId, {
    lots: [sampleLot({ sourceIdentifier: 'opened' }), sampleLot({ sourceIdentifier: 'unopened' })],
    origin: 'second.csv',
  });
  const opportunities = await ports.opportunities.forGroup(opportunity.groupId);
  const opened = required(opportunities.find((each) => each.lot.sourceIdentifier === 'opened'));
  const unopened = required(opportunities.find((each) => each.lot.sourceIdentifier === 'unopened'));
  await showLot(ports, second, opened.id);
  const group = await lotRecordsOfGroup(ports, opportunity.groupId);
  for (const each of opportunities) {
    const records = group.recordsOf(each);
    const alone = await lotRecords(ports, each, null);
    expect(records).toStrictEqual(
      groupVersionOf(alone, records, {
        hasStored: each.id !== unopened.id,
        hasVersions: each.id === opportunity.id,
      }),
    );
    expect(records.stored.costLines.map((line) => line.label)).toStrictEqual(
      alone.stored.costLines.map((line) => line.label),
    );
    const page = await analyzeOpportunity(ports, each, null, null);
    const settled = settlingAnalysis(each, records);
    expect(settled).toStrictEqual({
      hasCeiling: page.ceilingInCents != null,
      judgment: { ...page.judgment, maximumBidInCents: settled.judgment.maximumBidInCents },
      stageJudgments: page.stageJudgments,
      stageWait: page.stageWait,
      tasks: page.tasks,
      usesDefaultTarget: page.usesDefaultTarget,
    });
    expect(settled).toStrictEqual(settlingAnalysis(each, alone));
  }
  await expect(ports.scenarios.find(unopened.id)).resolves.toBeNull();
});

test('lists every lot with the numbers its page shows', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await addRecords(ports, first, opportunity);
  await importLots(ports, first, opportunity.groupId, {
    lots: [sampleLot({ sourceIdentifier: 'unopened' })],
    origin: 'second.csv',
  });
  const items = await listOpportunities(ports, first, opportunity.groupId);
  expect(items).toHaveLength(FEW_LOT_COUNT);
  for (const item of items) {
    const alone = await analyzeOpportunity(ports, item.opportunity, null, null);
    expect(item.analysis).toMatchObject({
      bidInCents: alone.bidInCents,
      evaluation: alone.evaluation,
      stageWait: alone.stageWait,
      upcomingStage: alone.upcomingStage,
    });
    expect(item.analysis.judgment).toStrictEqual({
      ...alone.judgment,
      maximumBidInCents: item.analysis.judgment.maximumBidInCents,
    });
    expect(item.confirmedFieldCount).toBe(confirmedFieldCount(alone));
  }
  expect(items.map((item) => item.confirmedFieldCount)).toStrictEqual([1, 0]);
});

test('reads the latest vote of each person and every bid of each lot in a group', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  await castVote(ports, first, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  await castVote(ports, second, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  await castVote(ports, first, opportunity.id, {
    choice: VoteChoice.AGAINST,
    subject: DecisionSubject.TRIAGE,
  });
  await recordBid(ports, first, opportunity.id, {
    amountInCents: PLANNED_BID_IN_CENTS,
    progressStatus: BidProgressStatus.PLANNED,
  });
  await recordBid(ports, first, opportunity.id, {
    amountInCents: PLANNED_BID_IN_CENTS,
    progressStatus: BidProgressStatus.PLACED,
  });
  const votes = await ports.votes.latestForGroup(opportunity.groupId, DecisionSubject.TRIAGE);
  expect(votes.get(opportunity.id)).toStrictEqual(
    await ports.votes.latest(opportunity.id, DecisionSubject.TRIAGE),
  );
  expect(votes.get(opportunity.id)?.map((vote) => vote.choice)).toStrictEqual([
    VoteChoice.FOR,
    VoteChoice.AGAINST,
  ]);
  const bids = await ports.bids.forGroup(opportunity.groupId);
  expect(bids.get(opportunity.id)).toStrictEqual(await ports.bids.forOpportunity(opportunity.id));
  expect(bids.get(opportunity.id)?.map((bid) => bid.progressStatus)).toStrictEqual([
    BidProgressStatus.PLANNED,
    BidProgressStatus.PLACED,
  ]);
});

test('reads a whole group in the same number of queries however many lots it has', async () => {
  const few = await groupQueryCounts(FEW_LOT_COUNT);
  const many = await groupQueryCounts(MANY_LOT_COUNT);
  expect(many).toStrictEqual(few);
});

type GroupQueryCounts = {
  bidsQueryCount: number;
  dailyJobQueryCount: number;
  listQueryCount: number;
};

test('leaves the maximum bid of a lot below the target to its page', async () => {
  const { group, opportunity, ports } = await importedLot();
  const records = await lotRecordsOfGroup(ports, group.id);
  const settled = settlingAnalysis(opportunity, records.recordsOf(opportunity));
  const page = await analyzeOpportunity(ports, opportunity, null, null);
  expect(page.monthsRows.length).toBeGreaterThan(0);
  expect(page.judgment.maximumBidInCents).not.toBeNull();
  expect(settled.judgment).toStrictEqual({ ...page.judgment, maximumBidInCents: null });
});

function groupVersionOf(alone: LotRecords, records: LotRecords, kept: KeptParts): LotRecords {
  return {
    ...alone,
    now: records.now,
    stored: kept.hasStored ? alone.stored : records.stored,
    versions: kept.hasVersions ? alone.versions : [],
  };
}

type KeptParts = { hasStored: boolean; hasVersions: boolean };
