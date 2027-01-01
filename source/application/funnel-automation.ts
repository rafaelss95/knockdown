import type { DigestEntry } from '#source/application/digest';
import type { Ports, SettledCard, StoredVote } from '#source/application/ports';
import type { SettlingAnalysis } from '#source/application/settling-analysis';
import type {
  Activity,
  ActivityDetail,
  Bid,
  DealMember,
  Digest,
  Opportunity,
  Person,
  PurchaseGroup,
} from '#source/application/stored-records';
import type { DecisionRule } from '#source/domain/decision';
import type { CardFacts } from '#source/domain/funnel';
import { requireGroup } from '#source/application/access';
import { buildDigest, hasNews } from '#source/application/digest';
import { lotRecords, lotRecordsOfGroup } from '#source/application/lot-records';
import { ruleFor } from '#source/application/people';
import { readCachedPorts } from '#source/application/read-cache';
import { settlingAnalysis } from '#source/application/settling-analysis';
import { votersFor } from '#source/application/voters';
import { ActivityKind } from '#source/domain/activity';
import { calendarDateOf } from '#source/domain/calendar';
import {
  DecisionOutcome,
  DecisionSubject,
  proposalRule,
  tallyVotes,
} from '#source/domain/decision';
import {
  FunnelColumn,
  isActiveColumn,
  isSettlingColumn,
  MoveReason,
  settleColumn,
} from '#source/domain/funnel';
import { criticalTaskCount } from '#source/domain/tasks';
import { totalOf } from '#source/domain/total';
import { Verdict } from '#source/domain/verdict';

const triageColumns: ReadonlySet<FunnelColumn> = new Set([
  FunnelColumn.DISCARDED,
  FunnelColumn.DISCOVERED,
]);

export async function settleOpportunity(
  ports: Ports,
  opportunity: Opportunity,
): Promise<Opportunity> {
  if (opportunity.isHeld || !isSettlingColumn(opportunity.funnelColumn)) {
    return opportunity;
  }
  const [auctionVotes, bids, context, latestMove, records, triageVotes] = await Promise.all([
    ports.votes.latest(opportunity.id, DecisionSubject.ENTER_AUCTION),
    ports.bids.forOpportunity(opportunity.id),
    funnelContext(ports, opportunity.groupId),
    ports.activities.latest(opportunity.id, ActivityKind.CARD_MOVED),
    lotRecords(ports, opportunity, null),
    ports.votes.latest(opportunity.id, DecisionSubject.TRIAGE),
  ]);
  const discardReason = discardReasonOf(opportunity, latestMove);
  if (isSkipped(opportunity, discardReason)) {
    return opportunity;
  }
  const facts = factsFrom(opportunity, settlingAnalysis(opportunity, records), context, {
    auctionVotes,
    bids,
    dealMembers: records.members,
    discardReason,
    triageVotes,
  });
  const card = settledCard(opportunity, facts, ports.clock());
  if (card == null) {
    return opportunity;
  }
  await ports.opportunities.settleCards([card]);
  return { ...opportunity, funnelColumn: card.funnelColumn, updatedAt: card.updatedAt };
}

export async function runDailyJob(ports: Ports): Promise<DailyRun> {
  const failures: DailyFailure[] = [];
  for (const group of await ports.groups.all()) {
    try {
      await runGroupDay(readCachedPorts(ports), group);
    } catch (error) {
      failures.push({
        groupId: group.id,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return { failures };
}

async function runGroupDay(ports: Ports, group: PurchaseGroup): Promise<void> {
  const today = calendarDateOf(ports.clock());
  const [lastRun] = await ports.activities.feed(group.id, [ActivityKind.DAILY_RUN], 1);
  const hasRunToday = lastRun != null && calendarDateOf(lastRun.createdAt) === today;
  const run = await settleGroup(ports, group.id, null, null);
  const digest = buildDigest(run.entries, today);
  const emailedCount = hasNews(digest) && !hasRunToday ? await sendDigest(ports, group, digest) : 0;
  await checkLists(ports, group);
  await ports.activities.add({
    createdAt: ports.clock(),
    createdBy: null,
    detail: {
      checked: run.checkedCount,
      criticalTasks: run.criticalTaskCount,
      emailed: emailedCount,
      moved: run.movedCount,
      worthwhile: digest.worthwhileLots.length,
    },
    groupId: group.id,
    isAutomatic: true,
    kind: ActivityKind.DAILY_RUN,
    opportunityId: null,
  });
}

async function checkLists(ports: Ports, group: PurchaseGroup): Promise<void> {
  for (const state of group.savedSearch.states) {
    const check = await ports.listProbe.check(state);
    await ports.activities.add({
      createdAt: ports.clock(),
      createdBy: null,
      detail: { httpStatus: check.httpStatus, isAvailable: check.isAvailable ? 1 : 0, state },
      groupId: group.id,
      isAutomatic: true,
      kind: ActivityKind.LIST_CHECKED,
      opportunityId: null,
    });
  }
}

async function sendDigest(ports: Ports, group: PurchaseGroup, digest: Digest): Promise<number> {
  const members = await ports.groups.members(group.id);
  return ports.notifier.sendDigest({
    digest,
    groupName: group.name,
    recipients: members.map((person) => person.email),
  });
}

export async function settleTriage(ports: Ports, actor: Person, groupId: string): Promise<number> {
  await requireGroup(ports, actor.id, groupId);
  const run = await settleGroup(ports, groupId, triageColumns, null);
  return run.movedCount;
}

export async function settleOpportunities(
  ports: Ports,
  groupId: string,
  opportunityIds: ReadonlyArray<string>,
): Promise<void> {
  if (opportunityIds.length > 0) {
    await settleGroup(ports, groupId, null, new Set(opportunityIds));
  }
}

async function settleGroup(
  ports: Ports,
  groupId: string,
  columns: ReadonlySet<FunnelColumn> | null,
  opportunityIds: ReadonlySet<string> | null,
): Promise<GroupRun> {
  const [group, latestMoves, opportunities] = await Promise.all([
    settlingGroup(ports, groupId),
    ports.activities.latestForGroup(groupId, ActivityKind.CARD_MOVED),
    ports.opportunities.forGroup(groupId),
  ]);
  const now = ports.clock();
  const cards: SettledCard[] = [];
  const criticalTaskCounts: number[] = [];
  const entries: DigestEntry[] = [];
  for (const opportunity of opportunities) {
    const discardReason = discardReasonOf(opportunity, latestMoves.get(opportunity.id) ?? null);
    if (!isChosen(opportunity, columns, opportunityIds) || isSkipped(opportunity, discardReason)) {
      continue;
    }
    const { analysis, facts } = group.settle(opportunity, discardReason);
    const card = opportunity.isHeld ? null : settledCard(opportunity, facts, now);
    const column = card?.funnelColumn ?? opportunity.funnelColumn;
    if (card != null) {
      cards.push(card);
    }
    criticalTaskCounts.push(isActiveColumn(column) ? criticalTaskCount(analysis.tasks) : 0);
    entries.push({ analysis, opportunity: { ...opportunity, funnelColumn: column } });
  }
  await ports.opportunities.settleCards(cards);
  return {
    checkedCount: entries.length,
    criticalTaskCount: totalOf(criticalTaskCounts),
    entries,
    movedCount: cards.length,
  };
}

function isChosen(
  opportunity: Opportunity,
  columns: ReadonlySet<FunnelColumn> | null,
  opportunityIds: ReadonlySet<string> | null,
): boolean {
  const { funnelColumn, id } = opportunity;
  return (
    isSettlingColumn(funnelColumn) &&
    isIncluded(columns, funnelColumn) &&
    isIncluded(opportunityIds, id)
  );
}

function isIncluded<T>(chosen: ReadonlySet<T> | null, value: T): boolean {
  return chosen == null || chosen.has(value);
}

async function settlingGroup(ports: Ports, groupId: string): Promise<SettlingGroup> {
  const [auctionVotes, bids, context, records, triageVotes] = await Promise.all([
    ports.votes.latestForGroup(groupId, DecisionSubject.ENTER_AUCTION),
    ports.bids.forGroup(groupId),
    funnelContext(ports, groupId),
    lotRecordsOfGroup(ports, groupId),
    ports.votes.latestForGroup(groupId, DecisionSubject.TRIAGE),
  ]);
  return {
    settle: (opportunity, discardReason): SettlingLot => {
      const settling = records.recordsOf(opportunity);
      const analysis = settlingAnalysis(opportunity, settling);
      const facts = factsFrom(opportunity, analysis, context, {
        auctionVotes: auctionVotes.get(opportunity.id) ?? [],
        bids: bids.get(opportunity.id) ?? [],
        dealMembers: settling.members,
        discardReason,
        triageVotes: triageVotes.get(opportunity.id) ?? [],
      });
      return { analysis, facts };
    },
  };
}

async function funnelContext(ports: Ports, groupId: string): Promise<FunnelContext> {
  const [auctionRule, people, triageRule] = await Promise.all([
    ruleFor(ports, groupId, DecisionSubject.ENTER_AUCTION),
    ports.groups.members(groupId),
    ruleFor(ports, groupId, DecisionSubject.TRIAGE),
  ]);
  return { auctionRule, people, triageRule };
}

function discardReasonOf(opportunity: Opportunity, latestMove: Activity | null): MoveReason | null {
  if (
    opportunity.funnelColumn !== FunnelColumn.DISCARDED ||
    latestMove == null ||
    !latestMove.isAutomatic
  ) {
    return null;
  }
  const { reason } = latestMove.detail;
  return Object.values(MoveReason).find((member) => member === reason) ?? null;
}

function isSkipped(opportunity: Opportunity, discardReason: MoveReason | null): boolean {
  if (opportunity.archive != null) {
    return true;
  }
  return (
    opportunity.funnelColumn === FunnelColumn.DISCARDED && discardReason !== MoveReason.VERDICT_LOSS
  );
}

function factsFrom(
  opportunity: Opportunity,
  analysis: SettlingAnalysis,
  context: FunnelContext,
  card: CardRecords,
): CardFacts {
  const voters = votersFor(context.people, card.dealMembers, opportunity.shareMode);
  const auction = tallyVotes(
    proposalRule(card.auctionVotes, context.auctionRule),
    voters,
    card.auctionVotes,
  );
  return {
    bidProgressStatus: card.bids.at(-1)?.progressStatus ?? null,
    criticalTaskCount: criticalTaskCount(analysis.tasks),
    discardReason: card.discardReason,
    hasBidDecision: auction.outcome === DecisionOutcome.APPROVED,
    hasCeiling: analysis.hasCeiling,
    hasNoticeLink: opportunity.noticeLink.length > 0,
    hasPropertyRecordLink: opportunity.propertyRecordLink.length > 0,
    triageOutcome: tallyVotes(
      proposalRule(card.triageVotes, context.triageRule),
      voters,
      card.triageVotes,
    ).outcome,
    verdict: analysis.usesDefaultTarget ? Verdict.INCOMPLETE : analysis.judgment.verdict,
  };
}

function settledCard(opportunity: Opportunity, facts: CardFacts, now: string): SettledCard | null {
  const settlement = settleColumn(opportunity.funnelColumn, facts);
  if (settlement.moves.length === 0) {
    return null;
  }
  const activities: Activity[] = [];
  let from = opportunity.funnelColumn;
  for (const move of settlement.moves) {
    activities.push(
      automaticActivity(opportunity, ActivityKind.CARD_MOVED, now, {
        from,
        reason: move.reason,
        to: move.to,
      }),
    );
    from = move.to;
  }
  return { activities, funnelColumn: settlement.column, id: opportunity.id, updatedAt: now };
}

export function automaticActivity(
  opportunity: Opportunity,
  kind: ActivityKind,
  createdAt: string,
  detail: ActivityDetail,
): Activity {
  return {
    createdAt,
    createdBy: null,
    detail,
    groupId: opportunity.groupId,
    isAutomatic: true,
    kind,
    opportunityId: opportunity.id,
  };
}

type CardRecords = {
  auctionVotes: ReadonlyArray<StoredVote>;
  bids: ReadonlyArray<Bid>;
  dealMembers: ReadonlyArray<DealMember>;
  discardReason: MoveReason | null;
  triageVotes: ReadonlyArray<StoredVote>;
};

type DailyFailure = { groupId: string; message: string };

type DailyRun = { failures: ReadonlyArray<DailyFailure> };

type FunnelContext = {
  auctionRule: DecisionRule;
  people: ReadonlyArray<Person>;
  triageRule: DecisionRule;
};

type GroupRun = {
  checkedCount: number;
  criticalTaskCount: number;
  entries: ReadonlyArray<DigestEntry>;
  movedCount: number;
};

type SettlingGroup = {
  settle: (opportunity: Opportunity, discardReason: MoveReason | null) => SettlingLot;
};

type SettlingLot = { analysis: SettlingAnalysis; facts: CardFacts };
