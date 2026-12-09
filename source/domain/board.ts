import { BidStatus } from "#source/domain/bid.ts";
import { DecisionOutcome } from "#source/domain/decision.ts";
import { Verdict } from "#source/domain/verdict.ts";

export enum BoardColumn {
  BID_PLACED = "bid-placed",
  DILIGENCE = "diligence",
  DISCARDED = "discarded",
  DISCOVERED = "discovered",
  IN_ANALYSIS = "in-analysis",
  READY_TO_BID = "ready-to-bid",
  WON = "won",
}

export enum ManualMoveProblem {
  REASON_REQUIRED = "reason-required",
  SAME_COLUMN = "same-column",
}

export enum MoveReason {
  BID_PLACED = "bid-placed",
  BID_WON = "bid-won",
  DOCUMENTS_RECORDED = "documents-recorded",
  READY_FOR_BID = "ready-for-bid",
  TRIAGE_APPROVED = "triage-approved",
  TRIAGE_REJECTED = "triage-rejected",
  UNDONE = "undone",
  VERDICT_LOSS = "verdict-loss",
  VERDICT_RECOVERED = "verdict-recovered",
  VERDICT_WORTHWHILE = "verdict-worthwhile",
}

const columnOrder = [
  BoardColumn.DISCOVERED,
  BoardColumn.IN_ANALYSIS,
  BoardColumn.DILIGENCE,
  BoardColumn.READY_TO_BID,
  BoardColumn.BID_PLACED,
  BoardColumn.WON,
  BoardColumn.DISCARDED,
] as const;

export function boardColumns(): readonly BoardColumn[] {
  return columnOrder;
}

export function isActiveColumn(column: BoardColumn): boolean {
  return column !== BoardColumn.DISCARDED && column !== BoardColumn.WON;
}

export function boardColumnNamed(text: string): BoardColumn | null {
  return columnOrder.find((column) => column === text) ?? null;
}

export function automaticMove(column: BoardColumn, facts: CardFacts): BoardMove | null {
  switch (column) {
    case BoardColumn.BID_PLACED: {
      return facts.bidStatus === BidStatus.WON
        ? { reason: MoveReason.BID_WON, to: BoardColumn.WON }
        : null;
    }
    case BoardColumn.DILIGENCE: {
      return isReadyForBid(facts)
        ? { reason: MoveReason.READY_FOR_BID, to: BoardColumn.READY_TO_BID }
        : null;
    }
    case BoardColumn.DISCARDED: {
      return isRecovered(facts)
        ? { reason: MoveReason.VERDICT_RECOVERED, to: BoardColumn.DISCOVERED }
        : null;
    }
    case BoardColumn.DISCOVERED: {
      return triageMove(facts.triageOutcome, facts.verdict);
    }
    case BoardColumn.IN_ANALYSIS: {
      return facts.hasNoticeLink && facts.hasPropertyRecordLink
        ? { reason: MoveReason.DOCUMENTS_RECORDED, to: BoardColumn.DILIGENCE }
        : null;
    }
    case BoardColumn.READY_TO_BID: {
      return facts.bidStatus === BidStatus.PLACED
        ? { reason: MoveReason.BID_PLACED, to: BoardColumn.BID_PLACED }
        : null;
    }
    case BoardColumn.WON: {
      return null;
    }
  }
}

export function isSettlingColumn(column: BoardColumn): boolean {
  return column !== BoardColumn.WON;
}

export function settleColumn(column: BoardColumn, facts: CardFacts): Settlement {
  const moves: BoardMove[] = [];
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
  from: BoardColumn,
  to: BoardColumn,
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

export function isHoldingMove(from: BoardColumn, to: BoardColumn): boolean {
  return columnOrder.indexOf(to) < columnOrder.indexOf(from) || to === BoardColumn.DISCARDED;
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

function triageMove(outcome: DecisionOutcome, verdict: Verdict): BoardMove | null {
  switch (outcome) {
    case DecisionOutcome.APPROVED: {
      return { reason: MoveReason.TRIAGE_APPROVED, to: BoardColumn.IN_ANALYSIS };
    }
    case DecisionOutcome.OPEN: {
      return verdictMove(verdict);
    }
    case DecisionOutcome.REJECTED: {
      return { reason: MoveReason.TRIAGE_REJECTED, to: BoardColumn.DISCARDED };
    }
  }
}

function verdictMove(verdict: Verdict): BoardMove | null {
  switch (verdict) {
    case Verdict.AT_RISK:
    case Verdict.BELOW_TARGET:
    case Verdict.INCOMPLETE: {
      return null;
    }
    case Verdict.LOSS: {
      return { reason: MoveReason.VERDICT_LOSS, to: BoardColumn.DISCARDED };
    }
    case Verdict.WORTHWHILE: {
      return { reason: MoveReason.VERDICT_WORTHWHILE, to: BoardColumn.IN_ANALYSIS };
    }
  }
}

export type BoardMove = {
  reason: MoveReason;
  to: BoardColumn;
};

export type CardFacts = {
  bidStatus: BidStatus | null;
  criticalTaskCount: number;
  discardReason: MoveReason | null;
  hasBidDecision: boolean;
  hasCeiling: boolean;
  hasNoticeLink: boolean;
  hasPropertyRecordLink: boolean;
  triageOutcome: DecisionOutcome;
  verdict: Verdict;
};

export type Settlement = {
  column: BoardColumn;
  moves: readonly BoardMove[];
};
