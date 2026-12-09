import type { LotAnalysis } from "#source/application/analysis.ts";
import type {
  Activity,
  ActivityDetail,
  Bid,
  Opportunity,
  Person,
  Ports,
  SettledCard,
  StoredVote,
} from "#source/application/ports.ts";
import type { CardFacts } from "#source/domain/board.ts";
import type { DecisionRule, Voter } from "#source/domain/decision.ts";
import { requireGroup } from "#source/application/access.ts";
import { analyzeOpportunity, analyzeRecords, groupRecords } from "#source/application/analysis.ts";
import { ruleFor } from "#source/application/people.ts";
import { ActivityKind } from "#source/application/ports.ts";
import {
  BoardColumn,
  isActiveColumn,
  isSettlingColumn,
  MoveReason,
  settleColumn,
} from "#source/domain/board.ts";
import { DecisionOutcome, DecisionSubject, tallyVotes } from "#source/domain/decision.ts";
import { criticalTaskCount } from "#source/domain/tasks.ts";

const triageColumns: ReadonlySet<BoardColumn> = new Set([
  BoardColumn.DISCARDED,
  BoardColumn.DISCOVERED,
]);

export async function settleOpportunity(
  ports: Ports,
  opportunity: Opportunity,
): Promise<Opportunity> {
  if (opportunity.isHeld || !isSettlingColumn(opportunity.boardColumn)) {
    return opportunity;
  }
  const discardReason = discardReasonOf(
    opportunity,
    await ports.activities.latest(opportunity.id, ActivityKind.CARD_MOVED),
  );
  if (isSkipped(opportunity, discardReason)) {
    return opportunity;
  }
  const analysis = await analyzeOpportunity(ports, opportunity, null, null);
  const facts = factsFrom(opportunity, analysis, await boardContext(ports, opportunity.groupId), {
    auctionVotes: await ports.votes.latest(opportunity.id, DecisionSubject.ENTER_AUCTION),
    bids: await ports.bids.forOpportunity(opportunity.id),
    discardReason,
    triageVotes: await ports.votes.latest(opportunity.id, DecisionSubject.TRIAGE),
  });
  const card = settledCard(opportunity, facts, ports.clock());
  if (card == null) {
    return opportunity;
  }
  await ports.opportunities.settleCards([card]);
  return { ...opportunity, boardColumn: card.boardColumn, updatedAt: card.updatedAt };
}

export async function runDailyJob(ports: Ports): Promise<number> {
  let movedCount = 0;
  for (const group of await ports.groups.all()) {
    const run = await settleGroup(ports, group.id, null);
    await ports.activities.add({
      createdAt: ports.clock(),
      createdBy: null,
      detail: {
        checked: run.checkedCount,
        criticalTasks: run.criticalTaskCount,
        moved: run.movedCount,
      },
      groupId: group.id,
      isAutomatic: true,
      kind: ActivityKind.DAILY_RUN,
      opportunityId: null,
    });
    movedCount += run.movedCount;
  }
  return movedCount;
}

export async function settleTriage(ports: Ports, actor: Person, groupId: string): Promise<number> {
  await requireGroup(ports, actor.id, groupId);
  const run = await settleGroup(ports, groupId, triageColumns);
  return run.movedCount;
}

export async function settleGroup(
  ports: Ports,
  groupId: string,
  columns: ReadonlySet<BoardColumn> | null,
): Promise<GroupRun> {
  const opportunities = await ports.opportunities.forGroup(groupId);
  const records = await groupRecords(ports, groupId);
  const context = await boardContext(ports, groupId);
  const auctionVotes = await ports.votes.latestForGroup(groupId, DecisionSubject.ENTER_AUCTION);
  const triageVotes = await ports.votes.latestForGroup(groupId, DecisionSubject.TRIAGE);
  const bids = await ports.bids.forGroup(groupId);
  const latestMoves = await ports.activities.latestForGroup(groupId, ActivityKind.CARD_MOVED);
  const now = ports.clock();
  const cards: SettledCard[] = [];
  const run = { checkedCount: 0, criticalTaskCount: 0, movedCount: 0 };
  for (const opportunity of opportunities) {
    if (columns != null && !columns.has(opportunity.boardColumn)) {
      continue;
    }
    if (!isSettlingColumn(opportunity.boardColumn)) {
      continue;
    }
    const discardReason = discardReasonOf(opportunity, latestMoves.get(opportunity.id) ?? null);
    if (isSkipped(opportunity, discardReason)) {
      continue;
    }
    run.checkedCount += 1;
    const analysis = analyzeRecords(opportunity, records.recordsOf(opportunity), null);
    const facts = factsFrom(opportunity, analysis, context, {
      auctionVotes: auctionVotes.get(opportunity.id) ?? [],
      bids: bids.get(opportunity.id) ?? [],
      discardReason,
      triageVotes: triageVotes.get(opportunity.id) ?? [],
    });
    const card = opportunity.isHeld ? null : settledCard(opportunity, facts, now);
    const column = card?.boardColumn ?? opportunity.boardColumn;
    if (card != null) {
      cards.push(card);
      run.movedCount += 1;
    }
    run.criticalTaskCount += isActiveColumn(column) ? criticalTaskCount(analysis.tasks) : 0;
  }
  await ports.opportunities.settleCards(cards);
  return run;
}

async function boardContext(ports: Ports, groupId: string): Promise<BoardContext> {
  const people = await ports.groups.members(groupId);
  return {
    auctionRule: await ruleFor(ports, groupId, DecisionSubject.ENTER_AUCTION),
    triageRule: await ruleFor(ports, groupId, DecisionSubject.TRIAGE),
    voters: people.map((person) => ({ personId: person.id, weight: 1 })),
  };
}

function discardReasonOf(opportunity: Opportunity, latestMove: Activity | null): MoveReason | null {
  if (
    opportunity.boardColumn !== BoardColumn.DISCARDED ||
    latestMove == null ||
    !latestMove.isAutomatic
  ) {
    return null;
  }
  const reason = latestMove.detail["reason"];
  return Object.values(MoveReason).find((member) => member === reason) ?? null;
}

function isSkipped(opportunity: Opportunity, discardReason: MoveReason | null): boolean {
  return (
    opportunity.boardColumn === BoardColumn.DISCARDED && discardReason !== MoveReason.VERDICT_LOSS
  );
}

function factsFrom(
  opportunity: Opportunity,
  analysis: LotAnalysis,
  context: BoardContext,
  card: CardRecords,
): CardFacts {
  const auction = tallyVotes(context.auctionRule, context.voters, card.auctionVotes);
  return {
    bidStatus: card.bids.at(-1)?.status ?? null,
    criticalTaskCount: criticalTaskCount(analysis.tasks),
    discardReason: card.discardReason,
    hasBidDecision: auction.outcome === DecisionOutcome.APPROVED,
    hasCeiling: analysis.ceilingInCents != null,
    hasNoticeLink: opportunity.noticeLink.length > 0,
    hasPropertyRecordLink: opportunity.propertyRecordLink.length > 0,
    triageOutcome: tallyVotes(context.triageRule, context.voters, card.triageVotes).outcome,
    verdict: analysis.judgment.verdict,
  };
}

function settledCard(opportunity: Opportunity, facts: CardFacts, now: string): SettledCard | null {
  const settlement = settleColumn(opportunity.boardColumn, facts);
  if (settlement.moves.length === 0) {
    return null;
  }
  const activities: Activity[] = [];
  let from = opportunity.boardColumn;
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
  return { activities, boardColumn: settlement.column, id: opportunity.id, updatedAt: now };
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

type BoardContext = {
  auctionRule: DecisionRule;
  triageRule: DecisionRule;
  voters: readonly Voter[];
};

type CardRecords = {
  auctionVotes: readonly StoredVote[];
  bids: readonly Bid[];
  discardReason: MoveReason | null;
  triageVotes: readonly StoredVote[];
};

export type GroupRun = {
  checkedCount: number;
  criticalTaskCount: number;
  movedCount: number;
};
