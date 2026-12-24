import { expect, test } from 'vitest';
import type { Opportunity, Person, Ports } from '#source/application/ports';
import { analyzeOpportunity, analyzeRecords, groupRecords } from '#source/application/analysis';
import { groupBids, recordBid } from '#source/application/bids';
import { recordDebt } from '#source/application/debts';
import { answerChecklistItem, recordReview } from '#source/application/diligence';
import { runDailyJob } from '#source/application/funnel-automation';
import { importLots } from '#source/application/list-import';
import { recordLotField } from '#source/application/lot-fields';
import { AnalysisDepth } from '#source/application/lot-judgment';
import { listOpportunities } from '#source/application/opportunities';
import { showLot } from '#source/application/scenario-editing';
import { castVote } from '#source/application/votes';
import { confirmedFieldCount } from '#source/client/lot-facts-text';
import { BidProgressStatus } from '#source/domain/bid';
import { DebtKind, DebtPayer, DebtPaymentStatus } from '#source/domain/debt';
import { DecisionSubject, VoteChoice } from '#source/domain/decision';
import { ChecklistItem, ChecklistAnswerStatus } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { LotField } from '#source/domain/lot';
import { Profession } from '#source/domain/review';
import { countedDatabase, queriesOf } from '#tests/support/counted-database';
import { referenceDeal } from '#tests/support/deal-setup';
import { importedLot, ownerGroup } from '#tests/support/lot-setup';
import { sampleLot, testPorts } from '#tests/support/ports';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const DEBT_IN_CENTS = 150_000;
const DEBT_YEAR = 2025;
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
  await recordDebt(ports, actor, opportunity.id, {
    description: 'Unpaid tax',
    fineInCents: 0,
    interestInCents: 0,
    kind: DebtKind.MUNICIPAL_PROPERTY_TAX,
    payer: DebtPayer.BUYER,
    paymentStatus: DebtPaymentStatus.ACTIVE_DEBT,
    principalInCents: DEBT_IN_CENTS,
    referenceDate: '2026-12-08',
    source: 'City hall portal',
    year: DEBT_YEAR,
  });
  await recordReview(ports, actor, opportunity.id, {
    profession: Profession.LAWYER,
    professionalName: 'Ana Souza',
    registrationNumber: 'OAB/TO 1234',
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
  const { group, owner } = await ownerGroup(ports);
  const lots = Array.from({ length: lotCount }, (_, index) =>
    sampleLot({ sourceIdentifier: `lot-${String(index)}` }),
  );
  await importLots(ports, owner, group.id, lots, 'list.csv');
  for (const opportunity of await ports.opportunities.forGroup(group.id)) {
    await addRecords(ports, owner, opportunity);
    await castVote(ports, owner, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
    await recordBid(ports, owner, opportunity.id, PLANNED_BID_IN_CENTS, BidProgressStatus.PLANNED);
  }
  await runDailyJob(ports);
  return {
    bidsQueryCount: await queriesOf(counter, async () => groupBids(ports, owner, group.id)),
    dailyJobQueryCount: await queriesOf(counter, async () => runDailyJob(ports)),
    listQueryCount: await queriesOf(counter, async () => listOpportunities(ports, owner, group.id)),
  };
}

test('analyzes every lot of a group read at once exactly as it analyzes one lot', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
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

test('lists every lot with the numbers its page shows', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await addRecords(ports, first, opportunity);
  await importLots(
    ports,
    first,
    opportunity.groupId,
    [sampleLot({ sourceIdentifier: 'unopened' })],
    'second.csv',
  );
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
    expect(item.analysis.judgment).toEqual({
      ...alone.judgment,
      maximumBidInCents: item.analysis.judgment.maximumBidInCents,
    });
    expect(item.confirmedFieldCount).toBe(confirmedFieldCount(alone));
  }
  expect(items.map((item) => item.confirmedFieldCount)).toEqual([1, 0]);
});

test('reads the latest vote of each person and every bid of each lot in a group', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  await castVote(ports, first, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
  await castVote(ports, second, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.FOR);
  await castVote(ports, first, opportunity.id, DecisionSubject.TRIAGE, VoteChoice.AGAINST);
  await recordBid(ports, first, opportunity.id, PLANNED_BID_IN_CENTS, BidProgressStatus.PLANNED);
  await recordBid(ports, first, opportunity.id, PLANNED_BID_IN_CENTS, BidProgressStatus.PLACED);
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
  expect(bids.get(opportunity.id)?.map((bid) => bid.progressStatus)).toEqual([
    BidProgressStatus.PLANNED,
    BidProgressStatus.PLACED,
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
  const { group, opportunity, ports } = await importedLot();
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
