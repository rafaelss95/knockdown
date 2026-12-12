import type { LotAnalysis } from '#source/application/analysis';
import type { DigestEntry } from '#source/application/digest';
import type {
  Activity,
  ActivityDetail,
  Bid,
  Digest,
  Opportunity,
  Person,
  Ports,
  PurchaseGroup,
  SettledCard,
  StoredVote,
} from '#source/application/ports';
import type { DecisionRule, Voter } from '#source/domain/decision';
import type { CardFacts } from '#source/domain/pipeline';
import { requireGroup } from '#source/application/access';
import {
  AnalysisDepth,
  analyzeOpportunity,
  analyzeRecords,
  groupRecords,
} from '#source/application/analysis';
import { buildDigest, hasNews } from '#source/application/digest';
import { ruleFor } from '#source/application/people';
import { ActivityKind } from '#source/domain/activity';
import { calendarDateOf } from '#source/domain/calendar';
import { DecisionOutcome, DecisionSubject, tallyVotes } from '#source/domain/decision';
import {
  PipelineColumn,
  isActiveColumn,
  isSettlingColumn,
  MoveReason,
  settleColumn,
} from '#source/domain/pipeline';
import { criticalTaskCount } from '#source/domain/tasks';
import { Verdict } from '#source/domain/verdict';

const triageColumns: ReadonlySet<PipelineColumn> = new Set([
  PipelineColumn.DISCARDED,
  PipelineColumn.DISCOVERED,
]);

export async function settleOpportunity(
  ports: Ports,
  opportunity: Opportunity,
): Promise<Opportunity> {
  if (opportunity.isHeld || !isSettlingColumn(opportunity.pipelineColumn)) {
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
  const facts = factsFrom(
    opportunity,
    analysis,
    await pipelineContext(ports, opportunity.groupId),
    {
      auctionVotes: await ports.votes.latest(opportunity.id, DecisionSubject.ENTER_AUCTION),
      bids: await ports.bids.forOpportunity(opportunity.id),
      discardReason,
      triageVotes: await ports.votes.latest(opportunity.id, DecisionSubject.TRIAGE),
    },
  );
  const card = settledCard(opportunity, facts, ports.clock());
  if (card == null) {
    return opportunity;
  }
  await ports.opportunities.settleCards([card]);
  return { ...opportunity, pipelineColumn: card.pipelineColumn, updatedAt: card.updatedAt };
}

export async function runDailyJob(ports: Ports): Promise<number> {
  let movedCount = 0;
  for (const group of await ports.groups.all()) {
    const run = await settleGroup(ports, group.id, null);
    const digest = buildDigest(run.entries, calendarDateOf(ports.clock()));
    const emailedCount = hasNews(digest) ? await sendDigest(ports, group, digest) : 0;
    await checkLists(ports, group);
    await ports.activities.add({
      createdAt: ports.clock(),
      createdBy: null,
      detail: {
        checked: run.checkedCount,
        criticalTasks: run.criticalTaskCount,
        emailed: emailedCount,
        moved: run.movedCount,
        worthwhile: digest.worthwhile.length,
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
  const run = await settleGroup(ports, groupId, triageColumns);
  return run.movedCount;
}

async function settleGroup(
  ports: Ports,
  groupId: string,
  columns: ReadonlySet<PipelineColumn> | null,
): Promise<GroupRun> {
  const opportunities = await ports.opportunities.forGroup(groupId);
  const records = await groupRecords(ports, groupId);
  const context = await pipelineContext(ports, groupId);
  const auctionVotes = await ports.votes.latestForGroup(groupId, DecisionSubject.ENTER_AUCTION);
  const triageVotes = await ports.votes.latestForGroup(groupId, DecisionSubject.TRIAGE);
  const bids = await ports.bids.forGroup(groupId);
  const latestMoves = await ports.activities.latestForGroup(groupId, ActivityKind.CARD_MOVED);
  const now = ports.clock();
  const cards: SettledCard[] = [];
  const entries: DigestEntry[] = [];
  const run = { checkedCount: 0, criticalTaskCount: 0, entries, movedCount: 0 };
  for (const opportunity of opportunities) {
    if (columns != null && !columns.has(opportunity.pipelineColumn)) {
      continue;
    }
    if (!isSettlingColumn(opportunity.pipelineColumn)) {
      continue;
    }
    const discardReason = discardReasonOf(opportunity, latestMoves.get(opportunity.id) ?? null);
    if (isSkipped(opportunity, discardReason)) {
      continue;
    }
    run.checkedCount += 1;
    const analysis = analyzeRecords(
      opportunity,
      records.recordsOf(opportunity),
      null,
      AnalysisDepth.SUMMARY,
    );
    const facts = factsFrom(opportunity, analysis, context, {
      auctionVotes: auctionVotes.get(opportunity.id) ?? [],
      bids: bids.get(opportunity.id) ?? [],
      discardReason,
      triageVotes: triageVotes.get(opportunity.id) ?? [],
    });
    const card = opportunity.isHeld ? null : settledCard(opportunity, facts, now);
    const column = card?.pipelineColumn ?? opportunity.pipelineColumn;
    if (card != null) {
      cards.push(card);
      run.movedCount += 1;
    }
    entries.push({ analysis, opportunity: { ...opportunity, pipelineColumn: column } });
    run.criticalTaskCount += isActiveColumn(column) ? criticalTaskCount(analysis.tasks) : 0;
  }
  await ports.opportunities.settleCards(cards);
  return run;
}

async function pipelineContext(ports: Ports, groupId: string): Promise<PipelineContext> {
  const people = await ports.groups.members(groupId);
  return {
    auctionRule: await ruleFor(ports, groupId, DecisionSubject.ENTER_AUCTION),
    triageRule: await ruleFor(ports, groupId, DecisionSubject.TRIAGE),
    voters: people.map((person) => ({ personId: person.id, weight: 1 })),
  };
}

function discardReasonOf(opportunity: Opportunity, latestMove: Activity | null): MoveReason | null {
  if (
    opportunity.pipelineColumn !== PipelineColumn.DISCARDED ||
    latestMove == null ||
    !latestMove.isAutomatic
  ) {
    return null;
  }
  const reason = latestMove.detail.reason;
  return Object.values(MoveReason).find((member) => member === reason) ?? null;
}

function isSkipped(opportunity: Opportunity, discardReason: MoveReason | null): boolean {
  if (opportunity.archive != null) {
    return true;
  }
  return (
    opportunity.pipelineColumn === PipelineColumn.DISCARDED &&
    discardReason !== MoveReason.VERDICT_LOSS
  );
}

function factsFrom(
  opportunity: Opportunity,
  analysis: LotAnalysis,
  context: PipelineContext,
  card: CardRecords,
): CardFacts {
  const auction = tallyVotes(context.auctionRule, context.voters, card.auctionVotes);
  return {
    bidProgressStatus: card.bids.at(-1)?.progressStatus ?? null,
    criticalTaskCount: criticalTaskCount(analysis.tasks),
    discardReason: card.discardReason,
    hasBidDecision: auction.outcome === DecisionOutcome.APPROVED,
    hasCeiling: analysis.ceilingInCents != null,
    hasNoticeLink: opportunity.noticeLink.length > 0,
    hasPropertyRecordLink: opportunity.propertyRecordLink.length > 0,
    triageOutcome: tallyVotes(context.triageRule, context.voters, card.triageVotes).outcome,
    verdict: analysis.usesDefaultTarget ? Verdict.INCOMPLETE : analysis.judgment.verdict,
  };
}

function settledCard(opportunity: Opportunity, facts: CardFacts, now: string): SettledCard | null {
  const settlement = settleColumn(opportunity.pipelineColumn, facts);
  if (settlement.moves.length === 0) {
    return null;
  }
  const activities: Activity[] = [];
  let from = opportunity.pipelineColumn;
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
  return { activities, id: opportunity.id, pipelineColumn: settlement.column, updatedAt: now };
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

type PipelineContext = {
  readonly auctionRule: DecisionRule;
  readonly triageRule: DecisionRule;
  readonly voters: readonly Voter[];
};

type CardRecords = {
  readonly auctionVotes: readonly StoredVote[];
  readonly bids: readonly Bid[];
  readonly discardReason: MoveReason | null;
  readonly triageVotes: readonly StoredVote[];
};

type GroupRun = {
  readonly checkedCount: number;
  readonly criticalTaskCount: number;
  readonly entries: readonly DigestEntry[];
  readonly movedCount: number;
};
