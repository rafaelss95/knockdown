import { expect, test } from 'vitest';
import type { Opportunity, Person, Ports } from '#source/application/ports.ts';
import {
  AnalysisDepth,
  analyzeOpportunity,
  analyzeRecords,
  groupRecords,
} from '#source/application/analysis.ts';
import { groupBids, recordBid } from '#source/application/bids.ts';
import { recordDebt } from '#source/application/debts.ts';
import { answerChecklistItem, recordReview } from '#source/application/diligence.ts';
import { importLots } from '#source/application/list-import.ts';
import { recordLotField } from '#source/application/lot-fields.ts';
import { listOpportunities } from '#source/application/opportunities.ts';
import { runDailyJob } from '#source/application/pipeline-automation.ts';
import { showLot } from '#source/application/scenario-editing.ts';
import { castVote } from '#source/application/votes.ts';
import { BidStatus } from '#source/domain/bid.ts';
import { DebtKind, DebtPayer, DebtStatus } from '#source/domain/debt.ts';
import { DecisionSubject, VoteChoice } from '#source/domain/decision.ts';
import { ChecklistItem, ChecklistStatus } from '#source/domain/diligence.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';
import { LotField } from '#source/domain/lot.ts';
import { Profession } from '#source/domain/review.ts';
import { countedDatabase, queriesOf } from '#tests/support/counted-database.ts';
import { referenceDeal } from '#tests/support/deal-setup.ts';
import { groupWithPeople, sampleLot, testPorts } from '#tests/support/ports.ts';
import { sqliteDatabase } from '#tests/support/sqlite-database.ts';

const DEBT_IN_CENTS = 150_000;
const DEBT_YEAR = 2025;
const MEASURED_AREA_IN_SQUARE_DECIMETERS = 4300;
const PLANNED_BID_IN_CENTS = 5_000_000;
const FEW_LOT_COUNT = 2;
const MANY_LOT_COUNT = 7;

async function addRecords(ports: Ports, actor: Person, opportunity: Opportunity): Promise<void> {
  await answerChecklistItem(ports, actor, opportunity.id, {
    item: ChecklistItem.MUNICIPAL_PROPERTY_TAX,
    note: 'Debt found on the portal',
    source: 'City hall portal',
    status: ChecklistStatus.CONCERN,
  });
  await recordDebt(ports, actor, opportunity.id, {
    description: 'Unpaid tax',
    fineInCents: 0,
    interestInCents: 0,
    kind: DebtKind.MUNICIPAL_PROPERTY_TAX,
    payer: DebtPayer.BUYER,
    principalInCents: DEBT_IN_CENTS,
    referenceDate: '2026-12-08',
    source: 'City hall portal',
    status: DebtStatus.ACTIVE_DEBT,
    year: DEBT_YEAR,
  });
  await recordReview(ports, actor, opportunity.id, {
    profession: Profession.LAWYER,
    professionalName: 'Ana Souza',
    registrationNumber: 'OAB/SE 1234',
    reviewedOn: '2026-12-08',
    scope: 'Read the notice and the property record.',
    subjects: [ChecklistItem.LIENS],
  });
  await recordLotField(
    ports,
    actor,
    opportunity.id,
    LotField.PRIVATE_AREA,
    MEASURED_AREA_IN_SQUARE_DECIMETERS,
    { evidenceClass: EvidenceClass.CONFIRMED, source: 'Property record' },
  );
}

async function groupQueryCounts(lotCount: number): Promise<GroupQueryCounts> {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const ports = testPorts(database);
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('the group needs an owner');
  }
  const lots = Array.from({ length: lotCount }, (_, index) =>
    sampleLot({ sourceIdentifier: `lot-${String(index)}` }),
  );
  await importLots(ports, owner, group.id, lots, 'list.csv');
  for (const opportunity of await ports.opportunities.forGroup(group.id)) {
    await addRecords(ports, owner, opportunity);
    await castVote(ports, owner, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
    await recordBid(ports, owner, opportunity.id, PLANNED_BID_IN_CENTS, BidStatus.PLANNED);
  }
  await runDailyJob(ports);
  return {
    bidsQueryCount: await queriesOf(counter, async () => groupBids(ports, owner, group.id)),
    dailyJobQueryCount: await queriesOf(counter, async () => runDailyJob(ports)),
    listQueryCount: await queriesOf(counter, async () => listOpportunities(ports, owner, group.id)),
  };
}

test('analyzes every lot of a group read at once exactly as it analyzes one lot', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second] = people;
  if (first == null || second == null) {
    return;
  }
  await addRecords(ports, first, opportunity);
  await importLots(
    ports,
    first,
    opportunity.groupId,
    [sampleLot({ sourceIdentifier: 'opened' }), sampleLot({ sourceIdentifier: 'unopened' })],
    'second.csv',
  );
  const opportunities = await ports.opportunities.forGroup(opportunity.groupId);
  const opened = opportunities.find((each) => each.lot.sourceIdentifier === 'opened');
  const unopened = opportunities.find((each) => each.lot.sourceIdentifier === 'unopened');
  if (opened == null || unopened == null) {
    return;
  }
  await showLot(ports, second, opened.id, null);
  const records = await groupRecords(ports, opportunity.groupId);
  for (const each of opportunities) {
    if (each.id === unopened.id) {
      continue;
    }
    expect(analyzeRecords(each, records.recordsOf(each), null, AnalysisDepth.FULL)).toEqual(
      await analyzeOpportunity(ports, each, null, null),
    );
  }
  const fresh = analyzeRecords(unopened, records.recordsOf(unopened), null, AnalysisDepth.FULL);
  const alone = await analyzeOpportunity(ports, unopened, null, null);
  expect(fresh.scenario.costLines.map((line) => line.label)).toEqual(
    alone.scenario.costLines.map((line) => line.label),
  );
  expect(fresh.tasks).toEqual(alone.tasks);
  await expect(ports.scenarios.find(unopened.id)).resolves.toBeNull();
});

test('reads the latest vote of each person and every bid of each lot in a group', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first, second] = people;
  if (first == null || second == null) {
    return;
  }
  await castVote(ports, first, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
  await castVote(ports, second, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
  await castVote(ports, first, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.AGAINST);
  await recordBid(ports, first, opportunity.id, PLANNED_BID_IN_CENTS, BidStatus.PLANNED);
  await recordBid(ports, first, opportunity.id, PLANNED_BID_IN_CENTS, BidStatus.PLACED);
  const votes = await ports.votes.latestForGroup(opportunity.groupId, DecisionSubject.TRIAGE);
  expect(votes.get(opportunity.id)).toEqual(
    await ports.votes.latest(opportunity.id, DecisionSubject.TRIAGE),
  );
  expect(votes.get(opportunity.id)?.map((vote) => vote.choice)).toEqual([
    VoteChoice.FOR,
    VoteChoice.AGAINST,
  ]);
  const bids = await ports.bids.forGroup(opportunity.groupId);
  expect(bids.get(opportunity.id)).toEqual(await ports.bids.forOpportunity(opportunity.id));
  expect(bids.get(opportunity.id)?.map((bid) => bid.status)).toEqual([
    BidStatus.PLANNED,
    BidStatus.PLACED,
  ]);
});

test('reads a whole group in the same number of queries however many lots it has', async () => {
  const few = await groupQueryCounts(FEW_LOT_COUNT);
  const many = await groupQueryCounts(MANY_LOT_COUNT);
  expect(many).toEqual(few);
});

type GroupQueryCounts = {
  bidsQueryCount: number;
  dailyJobQueryCount: number;
  listQueryCount: number;
};

test('leaves the sensitivity tables out of a summary for the lists', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], 'list.csv');
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  if (opportunity == null) {
    return;
  }
  const records = await groupRecords(ports, group.id);
  const summary = analyzeRecords(
    opportunity,
    records.recordsOf(opportunity),
    null,
    AnalysisDepth.SUMMARY,
  );
  const full = analyzeRecords(
    opportunity,
    records.recordsOf(opportunity),
    null,
    AnalysisDepth.FULL,
  );
  expect(summary.monthsRows).toEqual([]);
  expect(summary.salePriceRows).toEqual([]);
  expect(full.monthsRows.length).toBeGreaterThan(0);
  expect(summary.judgment).toEqual({ ...full.judgment, maximumBidInCents: null });
});
