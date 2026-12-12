import { BidProgressStatus } from '#source/domain/bid';
import { DecisionOutcome } from '#source/domain/decision';
import { Verdict } from '#source/domain/verdict';

export enum PipelineColumn {
  BID_PLACED = 'bid-placed',
  DILIGENCE = 'diligence',
  DISCARDED = 'discarded',
  DISCOVERED = 'discovered',
  IN_ANALYSIS = 'in-analysis',
  READY_TO_BID = 'ready-to-bid',
  WON = 'won',
}

export enum ManualMoveProblem {
  REASON_REQUIRED = 'reason-required',
  SAME_COLUMN = 'same-column',
}

export enum MoveReason {
  BID_PLACED = 'bid-placed',
  BID_WON = 'bid-won',
  DOCUMENTS_RECORDED = 'documents-recorded',
  READY_FOR_BID = 'ready-for-bid',
  TRIAGE_APPROVED = 'triage-approved',
  TRIAGE_REJECTED = 'triage-rejected',
  UNDONE = 'undone',
  VERDICT_LOSS = 'verdict-loss',
  VERDICT_RECOVERED = 'verdict-recovered',
  VERDICT_WORTHWHILE = 'verdict-worthwhile',
}

export const pipelineColumns = [
  PipelineColumn.DISCOVERED,
  PipelineColumn.IN_ANALYSIS,
  PipelineColumn.DILIGENCE,
  PipelineColumn.READY_TO_BID,
  PipelineColumn.BID_PLACED,
  PipelineColumn.WON,
  PipelineColumn.DISCARDED,
] as const;

export const movesAskingReason: Readonly<Record<PipelineColumn, readonly PipelineColumn[]>> = {
  [PipelineColumn.BID_PLACED]: [
    PipelineColumn.DILIGENCE,
    PipelineColumn.DISCARDED,
    PipelineColumn.DISCOVERED,
    PipelineColumn.IN_ANALYSIS,
    PipelineColumn.READY_TO_BID,
  ],
  [PipelineColumn.DILIGENCE]: [
    PipelineColumn.DISCARDED,
    PipelineColumn.DISCOVERED,
    PipelineColumn.IN_ANALYSIS,
  ],
  [PipelineColumn.DISCARDED]: [
    PipelineColumn.BID_PLACED,
    PipelineColumn.DILIGENCE,
    PipelineColumn.DISCOVERED,
    PipelineColumn.IN_ANALYSIS,
    PipelineColumn.READY_TO_BID,
    PipelineColumn.WON,
  ],
  [PipelineColumn.DISCOVERED]: [PipelineColumn.DISCARDED],
  [PipelineColumn.IN_ANALYSIS]: [PipelineColumn.DISCARDED, PipelineColumn.DISCOVERED],
  [PipelineColumn.READY_TO_BID]: [
    PipelineColumn.DILIGENCE,
    PipelineColumn.DISCARDED,
    PipelineColumn.DISCOVERED,
    PipelineColumn.IN_ANALYSIS,
  ],
  [PipelineColumn.WON]: [
    PipelineColumn.BID_PLACED,
    PipelineColumn.DILIGENCE,
    PipelineColumn.DISCARDED,
    PipelineColumn.DISCOVERED,
    PipelineColumn.IN_ANALYSIS,
    PipelineColumn.READY_TO_BID,
  ],
};

export function isActiveColumn(column: PipelineColumn): boolean {
  return column !== PipelineColumn.DISCARDED && column !== PipelineColumn.WON;
}

export function pipelineColumnNamed(text: string): PipelineColumn | null {
  return pipelineColumns.find((column) => column === text) ?? null;
}

function wonBidMove(progressStatus: BidProgressStatus | null): PipelineMove | null {
  switch (progressStatus) {
    case BidProgressStatus.LOST:
    case BidProgressStatus.OUTBID:
    case BidProgressStatus.PLACED:
    case BidProgressStatus.PLANNED:
    case BidProgressStatus.WITHDRAWN:
    case null:
      return null;
    case BidProgressStatus.WON:
      return { reason: MoveReason.BID_WON, to: PipelineColumn.WON };
  }
}

function placedBidMove(progressStatus: BidProgressStatus | null): PipelineMove | null {
  switch (progressStatus) {
    case BidProgressStatus.LOST:
    case BidProgressStatus.OUTBID:
    case BidProgressStatus.PLANNED:
    case BidProgressStatus.WITHDRAWN:
    case BidProgressStatus.WON:
    case null:
      return null;
    case BidProgressStatus.PLACED:
      return { reason: MoveReason.BID_PLACED, to: PipelineColumn.BID_PLACED };
  }
}

export function automaticMove(column: PipelineColumn, facts: CardFacts): PipelineMove | null {
  switch (column) {
    case PipelineColumn.BID_PLACED:
      return wonBidMove(facts.bidProgressStatus);
    case PipelineColumn.DILIGENCE:
      return isReadyForBid(facts)
        ? { reason: MoveReason.READY_FOR_BID, to: PipelineColumn.READY_TO_BID }
        : null;
    case PipelineColumn.DISCARDED:
      return isRecovered(facts)
        ? { reason: MoveReason.VERDICT_RECOVERED, to: PipelineColumn.DISCOVERED }
        : null;
    case PipelineColumn.DISCOVERED:
      return triageMove(facts.triageOutcome, facts.verdict);
    case PipelineColumn.IN_ANALYSIS:
      return facts.hasNoticeLink && facts.hasPropertyRecordLink
        ? { reason: MoveReason.DOCUMENTS_RECORDED, to: PipelineColumn.DILIGENCE }
        : null;
    case PipelineColumn.READY_TO_BID:
      return placedBidMove(facts.bidProgressStatus);
    case PipelineColumn.WON:
      return null;
  }
}

export function isSettlingColumn(column: PipelineColumn): boolean {
  return column !== PipelineColumn.WON;
}

export function settleColumn(column: PipelineColumn, facts: CardFacts): Settlement {
  const moves: PipelineMove[] = [];
  const visited = new Set([column]);
  let current = column;
  let move = automaticMove(current, facts);
  while (move != null && !visited.has(move.to)) {
    moves.push(move);
    visited.add(move.to);
    current = move.to;
    move = automaticMove(current, facts);
  }
  return { column: current, moves };
}

export function manualMoveProblem(
  from: PipelineColumn,
  to: PipelineColumn,
  reason: string,
): ManualMoveProblem | null {
  if (from === to) {
    return ManualMoveProblem.SAME_COLUMN;
  }
  if (isHoldingMove(from, to) && reason.trim().length === 0) {
    return ManualMoveProblem.REASON_REQUIRED;
  }
  return null;
}

export function isHoldingMove(from: PipelineColumn, to: PipelineColumn): boolean {
  return (
    pipelineColumns.indexOf(to) < pipelineColumns.indexOf(from) || to === PipelineColumn.DISCARDED
  );
}

function isRecovered(facts: CardFacts): boolean {
  const hasProfit = facts.verdict === Verdict.WORTHWHILE || facts.verdict === Verdict.BELOW_TARGET;
  return (
    facts.discardReason === MoveReason.VERDICT_LOSS &&
    hasProfit &&
    facts.triageOutcome !== DecisionOutcome.REJECTED
  );
}

function isReadyForBid(facts: CardFacts): boolean {
  return facts.criticalTaskCount === 0 && facts.hasCeiling && facts.hasBidDecision;
}

function triageMove(outcome: DecisionOutcome, verdict: Verdict): PipelineMove | null {
  switch (outcome) {
    case DecisionOutcome.APPROVED:
      return { reason: MoveReason.TRIAGE_APPROVED, to: PipelineColumn.IN_ANALYSIS };
    case DecisionOutcome.OPEN:
      return verdictMove(verdict);
    case DecisionOutcome.REJECTED:
      return { reason: MoveReason.TRIAGE_REJECTED, to: PipelineColumn.DISCARDED };
  }
}

function verdictMove(verdict: Verdict): PipelineMove | null {
  switch (verdict) {
    case Verdict.AT_RISK:
    case Verdict.BELOW_TARGET:
    case Verdict.INCOMPLETE:
      return null;
    case Verdict.LOSS:
      return { reason: MoveReason.VERDICT_LOSS, to: PipelineColumn.DISCARDED };
    case Verdict.WORTHWHILE:
      return { reason: MoveReason.VERDICT_WORTHWHILE, to: PipelineColumn.IN_ANALYSIS };
  }
}

export type PipelineMove = { readonly reason: MoveReason; readonly to: PipelineColumn };

export type CardFacts = {
  readonly bidProgressStatus: BidProgressStatus | null;
  readonly criticalTaskCount: number;
  readonly discardReason: MoveReason | null;
  readonly hasBidDecision: boolean;
  readonly hasCeiling: boolean;
  readonly hasNoticeLink: boolean;
  readonly hasPropertyRecordLink: boolean;
  readonly triageOutcome: DecisionOutcome;
  readonly verdict: Verdict;
};

export type Settlement = {
  readonly column: PipelineColumn;
  readonly moves: readonly PipelineMove[];
};
