import type { LotAnalysis } from "#source/application/analysis.ts";
import type {
  Activity,
  ActivityDetail,
  Bid,
  Opportunity,
  Ports,
  StoredVote,
} from "#source/application/ports.ts";
import type { CardFacts } from "#source/domain/board.ts";
import type { DecisionRule, Voter } from "#source/domain/decision.ts";
import { analyzeOpportunity, analyzeRecords, groupRecords } from "#source/application/analysis.ts";
import { ruleFor } from "#source/application/people.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { isActiveColumn, settleColumn } from "#source/domain/board.ts";
import { DecisionOutcome, DecisionSubject, tallyVotes } from "#source/domain/decision.ts";
import { criticalTaskCount } from "#source/domain/tasks.ts";

export async function settleOpportunity(
  ports: Ports,
  opportunity: Opportunity,
): Promise<Opportunity> {
  if (opportunity.isHeld || !isActiveColumn(opportunity.boardColumn)) {
    return opportunity;
  }
  const analysis = await analyzeOpportunity(ports, opportunity, null, null);
  const facts = factsFrom(opportunity, analysis, await boardContext(ports, opportunity.groupId), {
    auctionVotes: await ports.votes.latest(opportunity.id, DecisionSubject.ENTER_AUCTION),
    bids: await ports.bids.forOpportunity(opportunity.id),
    triageVotes: await ports.votes.latest(opportunity.id, DecisionSubject.TRIAGE),
  });
  return applySettlement(ports, opportunity, facts);
}

export async function runDailyJob(ports: Ports): Promise<number> {
  let movedCount = 0;
  for (const group of await ports.groups.all()) {
    const run = await settleGroup(ports, group.id);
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

async function settleGroup(ports: Ports, groupId: string): Promise<GroupRun> {
  const opportunities = await ports.opportunities.forGroup(groupId);
  const records = await groupRecords(ports, groupId);
  const context = await boardContext(ports, groupId);
  const auctionVotes = await ports.votes.latestForGroup(groupId, DecisionSubject.ENTER_AUCTION);
  const triageVotes = await ports.votes.latestForGroup(groupId, DecisionSubject.TRIAGE);
  const bids = await ports.bids.forGroup(groupId);
  const run = { checkedCount: opportunities.length, criticalTaskCount: 0, movedCount: 0 };
  for (const opportunity of opportunities) {
    if (!isActiveColumn(opportunity.boardColumn)) {
      continue;
    }
    const analysis = analyzeRecords(opportunity, records.recordsOf(opportunity), null);
    const facts = factsFrom(opportunity, analysis, context, {
      auctionVotes: auctionVotes.get(opportunity.id) ?? [],
      bids: bids.get(opportunity.id) ?? [],
      triageVotes: triageVotes.get(opportunity.id) ?? [],
    });
    const settled = opportunity.isHeld
      ? opportunity
      : await applySettlement(ports, opportunity, facts);
    run.movedCount += settled.boardColumn === opportunity.boardColumn ? 0 : 1;
    run.criticalTaskCount += isActiveColumn(settled.boardColumn)
      ? criticalTaskCount(analysis.tasks)
      : 0;
  }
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
    hasBidDecision: auction.outcome === DecisionOutcome.APPROVED,
    hasCeiling: analysis.ceilingInCents != null,
    hasNoticeLink: opportunity.noticeLink.length > 0,
    hasPropertyRecordLink: opportunity.propertyRecordLink.length > 0,
    triageOutcome: tallyVotes(context.triageRule, context.voters, card.triageVotes).outcome,
    verdict: analysis.judgment.verdict,
  };
}

async function applySettlement(
  ports: Ports,
  opportunity: Opportunity,
  facts: CardFacts,
): Promise<Opportunity> {
  const settlement = settleColumn(opportunity.boardColumn, facts);
  if (settlement.moves.length === 0) {
    return opportunity;
  }
  const now = ports.clock();
  const settled = { ...opportunity, boardColumn: settlement.column, updatedAt: now };
  await ports.opportunities.update(settled);
  let from = opportunity.boardColumn;
  for (const move of settlement.moves) {
    await ports.activities.add(
      automaticActivity(opportunity, ActivityKind.CARD_MOVED, now, {
        from,
        reason: move.reason,
        to: move.to,
      }),
    );
    from = move.to;
  }
  return settled;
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
  triageVotes: readonly StoredVote[];
};

type GroupRun = {
  checkedCount: number;
  criticalTaskCount: number;
  movedCount: number;
};
