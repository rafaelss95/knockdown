import type { Activity, ActivityDetail, Opportunity, Ports } from "#source/application/ports.ts";
import type { CardFacts } from "#source/domain/board.ts";
import { analyzeOpportunity } from "#source/application/analysis.ts";
import { ruleFor } from "#source/application/people.ts";
import { ActivityKind } from "#source/application/ports.ts";
import { isActiveColumn, settleColumn } from "#source/domain/board.ts";
import { DecisionOutcome, DecisionSubject, tallyVotes } from "#source/domain/decision.ts";
import { criticalTaskCount } from "#source/domain/tasks.ts";

async function cardFacts(ports: Ports, opportunity: Opportunity): Promise<CardFacts> {
  const analysis = await analyzeOpportunity(ports, opportunity, null, null);
  const people = await ports.groups.members(opportunity.groupId);
  const voters = people.map((person) => ({ personId: person.id, weight: 1 }));
  const triageVotes = await ports.votes.latest(opportunity.id, DecisionSubject.TRIAGE);
  const auctionVotes = await ports.votes.latest(opportunity.id, DecisionSubject.ENTER_AUCTION);
  const bids = await ports.bids.forOpportunity(opportunity.id);
  const auctionRule = await ruleFor(ports, opportunity.groupId, DecisionSubject.ENTER_AUCTION);
  const triageRule = await ruleFor(ports, opportunity.groupId, DecisionSubject.TRIAGE);
  const auction = tallyVotes(auctionRule, voters, auctionVotes);
  return {
    bidStatus: bids.at(-1)?.status ?? null,
    criticalTaskCount: criticalTaskCount(analysis.tasks),
    hasBidDecision: auction.outcome === DecisionOutcome.APPROVED,
    hasCeiling: analysis.ceilingInCents != null,
    hasNoticeLink: opportunity.noticeLink.length > 0,
    hasPropertyRecordLink: opportunity.propertyRecordLink.length > 0,
    triageOutcome: tallyVotes(triageRule, voters, triageVotes).outcome,
  };
}

export async function settleOpportunity(
  ports: Ports,
  opportunity: Opportunity,
): Promise<Opportunity> {
  if (opportunity.isHeld || !isActiveColumn(opportunity.boardColumn)) {
    return opportunity;
  }
  const settlement = settleColumn(opportunity.boardColumn, await cardFacts(ports, opportunity));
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

export async function runDailyJob(ports: Ports): Promise<number> {
  let movedCount = 0;
  for (const group of await ports.groups.all()) {
    let groupMovedCount = 0;
    let criticalCount = 0;
    const opportunities = await ports.opportunities.forGroup(group.id);
    for (const opportunity of opportunities) {
      if (!isActiveColumn(opportunity.boardColumn)) {
        continue;
      }
      const settled = await settleOpportunity(ports, opportunity);
      if (settled.boardColumn !== opportunity.boardColumn) {
        groupMovedCount += 1;
      }
      if (!isActiveColumn(settled.boardColumn)) {
        continue;
      }
      const analysis = await analyzeOpportunity(ports, settled, null, null);
      criticalCount += criticalTaskCount(analysis.tasks);
    }
    await ports.activities.add({
      createdAt: ports.clock(),
      createdBy: null,
      detail: {
        checked: opportunities.length,
        criticalTasks: criticalCount,
        moved: groupMovedCount,
      },
      groupId: group.id,
      isAutomatic: true,
      kind: ActivityKind.DAILY_RUN,
      opportunityId: null,
    });
    movedCount += groupMovedCount;
  }
  return movedCount;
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
