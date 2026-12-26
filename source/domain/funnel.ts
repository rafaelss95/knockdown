import { BidProgressStatus } from '#source/domain/bid';
import { DecisionOutcome } from '#source/domain/decision';
import { memberNamed } from '#source/domain/enum-member';
import { Verdict } from '#source/domain/verdict';

export enum FunnelColumn {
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

export const funnelColumns = [
  FunnelColumn.DISCOVERED,
  FunnelColumn.IN_ANALYSIS,
  FunnelColumn.DILIGENCE,
  FunnelColumn.READY_TO_BID,
  FunnelColumn.BID_PLACED,
  FunnelColumn.WON,
  FunnelColumn.DISCARDED,
] as const;
export const movesAskingReason: Readonly<Record<FunnelColumn, ReadonlyArray<FunnelColumn>>> = {
  [FunnelColumn.BID_PLACED]: [
    FunnelColumn.DILIGENCE,
    FunnelColumn.DISCARDED,
    FunnelColumn.DISCOVERED,
    FunnelColumn.IN_ANALYSIS,
    FunnelColumn.READY_TO_BID,
  ],
  [FunnelColumn.DILIGENCE]: [
    FunnelColumn.DISCARDED,
    FunnelColumn.DISCOVERED,
    FunnelColumn.IN_ANALYSIS,
  ],
  [FunnelColumn.DISCARDED]: [
    FunnelColumn.BID_PLACED,
    FunnelColumn.DILIGENCE,
    FunnelColumn.DISCOVERED,
    FunnelColumn.IN_ANALYSIS,
    FunnelColumn.READY_TO_BID,
    FunnelColumn.WON,
  ],
  [FunnelColumn.DISCOVERED]: [FunnelColumn.DISCARDED],
  [FunnelColumn.IN_ANALYSIS]: [FunnelColumn.DISCARDED, FunnelColumn.DISCOVERED],
  [FunnelColumn.READY_TO_BID]: [
    FunnelColumn.DILIGENCE,
    FunnelColumn.DISCARDED,
    FunnelColumn.DISCOVERED,
    FunnelColumn.IN_ANALYSIS,
  ],
  [FunnelColumn.WON]: [
    FunnelColumn.BID_PLACED,
    FunnelColumn.DILIGENCE,
    FunnelColumn.DISCARDED,
    FunnelColumn.DISCOVERED,
    FunnelColumn.IN_ANALYSIS,
    FunnelColumn.READY_TO_BID,
  ],
};

export function isActiveColumn(column: FunnelColumn): boolean {
  return column !== FunnelColumn.DISCARDED && column !== FunnelColumn.WON;
}

export function funnelColumnNamed(text: string): FunnelColumn | null {
  return memberNamed(funnelColumns, text);
}

function wonBidMove(progressStatus: BidProgressStatus | null): FunnelMove | null {
  switch (progressStatus) {
    case BidProgressStatus.LOST:
    case BidProgressStatus.OUTBID:
    case BidProgressStatus.PLACED:
    case BidProgressStatus.PLANNED:
    case BidProgressStatus.WITHDRAWN:
      return null;
    case BidProgressStatus.WON:
      return { reason: MoveReason.BID_WON, to: FunnelColumn.WON };
    case null:
      return null;
  }
}

function placedBidMove(progressStatus: BidProgressStatus | null): FunnelMove | null {
  switch (progressStatus) {
    case BidProgressStatus.LOST:
    case BidProgressStatus.OUTBID:
      return null;
    case BidProgressStatus.PLACED:
      return { reason: MoveReason.BID_PLACED, to: FunnelColumn.BID_PLACED };
    case BidProgressStatus.PLANNED:
    case BidProgressStatus.WITHDRAWN:
    case BidProgressStatus.WON:
    case null:
      return null;
  }
}

export function automaticMove(column: FunnelColumn, facts: CardFacts): FunnelMove | null {
  switch (column) {
    case FunnelColumn.BID_PLACED:
      return wonBidMove(facts.bidProgressStatus);
    case FunnelColumn.DILIGENCE:
      return readyMove(facts);
    case FunnelColumn.DISCARDED:
      return recoveredMove(facts);
    case FunnelColumn.DISCOVERED:
      return triageMove(facts.triageOutcome, facts.verdict);
    case FunnelColumn.IN_ANALYSIS:
      return documentsMove(facts);
    case FunnelColumn.READY_TO_BID:
      return placedBidMove(facts.bidProgressStatus);
    case FunnelColumn.WON:
      return null;
  }
}

export function isSettlingColumn(column: FunnelColumn): boolean {
  return column !== FunnelColumn.WON;
}

export function settleColumn(column: FunnelColumn, facts: CardFacts): Settlement {
  const moves: FunnelMove[] = [];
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
  from: FunnelColumn,
  to: FunnelColumn,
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

export function isHoldingMove(from: FunnelColumn, to: FunnelColumn): boolean {
  return funnelColumns.indexOf(to) < funnelColumns.indexOf(from) || to === FunnelColumn.DISCARDED;
}

function recoveredMove(facts: CardFacts): FunnelMove | null {
  const hasProfit = facts.verdict === Verdict.WORTHWHILE || facts.verdict === Verdict.BELOW_TARGET;
  const isRecovered =
    facts.discardReason === MoveReason.VERDICT_LOSS &&
    hasProfit &&
    facts.triageOutcome !== DecisionOutcome.REJECTED;
  return isRecovered ? { reason: MoveReason.VERDICT_RECOVERED, to: FunnelColumn.DISCOVERED } : null;
}

function readyMove(facts: CardFacts): FunnelMove | null {
  const isReady = facts.criticalTaskCount === 0 && facts.hasCeiling && facts.hasBidDecision;
  return isReady ? { reason: MoveReason.READY_FOR_BID, to: FunnelColumn.READY_TO_BID } : null;
}

function documentsMove(facts: CardFacts): FunnelMove | null {
  return facts.hasNoticeLink && facts.hasPropertyRecordLink
    ? { reason: MoveReason.DOCUMENTS_RECORDED, to: FunnelColumn.DILIGENCE }
    : null;
}

function triageMove(outcome: DecisionOutcome, verdict: Verdict): FunnelMove | null {
  switch (outcome) {
    case DecisionOutcome.APPROVED:
      return { reason: MoveReason.TRIAGE_APPROVED, to: FunnelColumn.IN_ANALYSIS };
    case DecisionOutcome.OPEN:
      return verdictMove(verdict);
    case DecisionOutcome.REJECTED:
      return { reason: MoveReason.TRIAGE_REJECTED, to: FunnelColumn.DISCARDED };
  }
}

function verdictMove(verdict: Verdict): FunnelMove | null {
  switch (verdict) {
    case Verdict.AT_RISK:
    case Verdict.BELOW_TARGET:
    case Verdict.INCOMPLETE:
      return null;
    case Verdict.LOSS:
      return { reason: MoveReason.VERDICT_LOSS, to: FunnelColumn.DISCARDED };
    case Verdict.WORTHWHILE:
      return { reason: MoveReason.VERDICT_WORTHWHILE, to: FunnelColumn.IN_ANALYSIS };
  }
}

export type CardFacts = {
  bidProgressStatus: BidProgressStatus | null;
  criticalTaskCount: number;
  discardReason: MoveReason | null;
  hasBidDecision: boolean;
  hasCeiling: boolean;
  hasNoticeLink: boolean;
  hasPropertyRecordLink: boolean;
  triageOutcome: DecisionOutcome;
  verdict: Verdict;
};

export type FunnelMove = { reason: MoveReason; to: FunnelColumn };

export type Settlement = { column: FunnelColumn; moves: ReadonlyArray<FunnelMove> };
