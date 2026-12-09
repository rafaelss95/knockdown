import { expect, test } from "vitest";
import type { CardFacts } from "#source/domain/board.ts";
import { BidStatus } from "#source/domain/bid.ts";
import {
  automaticMove,
  BoardColumn,
  boardColumnNamed,
  boardColumns,
  isHoldingMove,
  ManualMoveProblem,
  manualMoveProblem,
  MoveReason,
  settleColumn,
} from "#source/domain/board.ts";
import { DecisionOutcome } from "#source/domain/decision.ts";
import { Verdict } from "#source/domain/verdict.ts";

const quiet: CardFacts = {
  bidStatus: null,
  criticalTaskCount: 0,
  discardReason: null,
  hasBidDecision: false,
  hasCeiling: false,
  hasNoticeLink: false,
  hasPropertyRecordLink: false,
  triageOutcome: DecisionOutcome.OPEN,
  verdict: Verdict.INCOMPLETE,
};
const ready: CardFacts = {
  ...quiet,
  hasBidDecision: true,
  hasCeiling: true,
  hasNoticeLink: true,
  hasPropertyRecordLink: true,
  triageOutcome: DecisionOutcome.APPROVED,
};

test("discards an open triage card whose verdict is a loss, but never against the votes", () => {
  const loss = { ...quiet, verdict: Verdict.LOSS };
  expect({
    approved: automaticMove(BoardColumn.DISCOVERED, {
      ...loss,
      triageOutcome: DecisionOutcome.APPROVED,
    }),
    belowTarget: automaticMove(BoardColumn.DISCOVERED, {
      ...quiet,
      verdict: Verdict.BELOW_TARGET,
    }),
    inAnalysis: automaticMove(BoardColumn.IN_ANALYSIS, loss),
    open: automaticMove(BoardColumn.DISCOVERED, loss),
    worthwhile: automaticMove(BoardColumn.DISCOVERED, { ...quiet, verdict: Verdict.WORTHWHILE }),
  }).toEqual({
    approved: { reason: MoveReason.TRIAGE_APPROVED, to: BoardColumn.IN_ANALYSIS },
    belowTarget: null,
    inAnalysis: null,
    open: { reason: MoveReason.VERDICT_LOSS, to: BoardColumn.DISCARDED },
    worthwhile: { reason: MoveReason.VERDICT_WORTHWHILE, to: BoardColumn.IN_ANALYSIS },
  });
});

test("brings back a card the verdict discarded once it stops losing money", () => {
  const discarded = { ...quiet, discardReason: MoveReason.VERDICT_LOSS };
  expect({
    belowTarget: settleColumn(BoardColumn.DISCARDED, {
      ...discarded,
      verdict: Verdict.BELOW_TARGET,
    }),
    byVotes: automaticMove(BoardColumn.DISCARDED, {
      ...quiet,
      discardReason: MoveReason.TRIAGE_REJECTED,
      verdict: Verdict.WORTHWHILE,
    }),
    incomplete: automaticMove(BoardColumn.DISCARDED, discarded),
    rejected: automaticMove(BoardColumn.DISCARDED, {
      ...discarded,
      triageOutcome: DecisionOutcome.REJECTED,
      verdict: Verdict.WORTHWHILE,
    }),
    worthwhile: settleColumn(BoardColumn.DISCARDED, { ...discarded, verdict: Verdict.WORTHWHILE }),
  }).toEqual({
    belowTarget: {
      column: BoardColumn.DISCOVERED,
      moves: [{ reason: MoveReason.VERDICT_RECOVERED, to: BoardColumn.DISCOVERED }],
    },
    byVotes: null,
    incomplete: null,
    rejected: null,
    worthwhile: {
      column: BoardColumn.IN_ANALYSIS,
      moves: [
        { reason: MoveReason.VERDICT_RECOVERED, to: BoardColumn.DISCOVERED },
        { reason: MoveReason.VERDICT_WORTHWHILE, to: BoardColumn.IN_ANALYSIS },
      ],
    },
  });
});

test("lists the columns in board order", () => {
  expect(boardColumns()).toEqual([
    BoardColumn.DISCOVERED,
    BoardColumn.IN_ANALYSIS,
    BoardColumn.DILIGENCE,
    BoardColumn.READY_TO_BID,
    BoardColumn.BID_PLACED,
    BoardColumn.WON,
    BoardColumn.DISCARDED,
  ]);
});

test("moves a card forward when the entry rule of the next column passes", () => {
  expect({
    approved: automaticMove(BoardColumn.DISCOVERED, ready),
    bidPlaced: automaticMove(BoardColumn.READY_TO_BID, { ...ready, bidStatus: BidStatus.PLACED }),
    bidWon: automaticMove(BoardColumn.BID_PLACED, { ...ready, bidStatus: BidStatus.WON }),
    documents: automaticMove(BoardColumn.IN_ANALYSIS, ready),
    readyForBid: automaticMove(BoardColumn.DILIGENCE, ready),
    rejected: automaticMove(BoardColumn.DISCOVERED, {
      ...quiet,
      triageOutcome: DecisionOutcome.REJECTED,
    }),
  }).toEqual({
    approved: { reason: MoveReason.TRIAGE_APPROVED, to: BoardColumn.IN_ANALYSIS },
    bidPlaced: { reason: MoveReason.BID_PLACED, to: BoardColumn.BID_PLACED },
    bidWon: { reason: MoveReason.BID_WON, to: BoardColumn.WON },
    documents: { reason: MoveReason.DOCUMENTS_RECORDED, to: BoardColumn.DILIGENCE },
    readyForBid: { reason: MoveReason.READY_FOR_BID, to: BoardColumn.READY_TO_BID },
    rejected: { reason: MoveReason.TRIAGE_REJECTED, to: BoardColumn.DISCARDED },
  });
});

test("keeps a card in place while its next rule fails", () => {
  expect(
    [
      automaticMove(BoardColumn.DISCOVERED, quiet),
      automaticMove(BoardColumn.IN_ANALYSIS, { ...ready, hasPropertyRecordLink: false }),
      automaticMove(BoardColumn.DILIGENCE, { ...ready, criticalTaskCount: 1 }),
      automaticMove(BoardColumn.READY_TO_BID, ready),
      automaticMove(BoardColumn.BID_PLACED, { ...ready, bidStatus: BidStatus.PLACED }),
      automaticMove(BoardColumn.WON, ready),
      automaticMove(BoardColumn.DISCARDED, ready),
    ].every((move) => move == null),
  ).toBe(true);
});

test("settles a card through every rule that passes", () => {
  expect(settleColumn(BoardColumn.DISCOVERED, { ...ready, bidStatus: BidStatus.PLACED })).toEqual({
    column: BoardColumn.BID_PLACED,
    moves: [
      { reason: MoveReason.TRIAGE_APPROVED, to: BoardColumn.IN_ANALYSIS },
      { reason: MoveReason.DOCUMENTS_RECORDED, to: BoardColumn.DILIGENCE },
      { reason: MoveReason.READY_FOR_BID, to: BoardColumn.READY_TO_BID },
      { reason: MoveReason.BID_PLACED, to: BoardColumn.BID_PLACED },
    ],
  });
  expect(settleColumn(BoardColumn.DISCOVERED, quiet)).toEqual({
    column: BoardColumn.DISCOVERED,
    moves: [],
  });
});

test("asks for a reason to move back or to discard", () => {
  expect({
    back: manualMoveProblem(BoardColumn.DILIGENCE, BoardColumn.IN_ANALYSIS, " "),
    backWithReason: manualMoveProblem(
      BoardColumn.DILIGENCE,
      BoardColumn.IN_ANALYSIS,
      "Notice changed",
    ),
    discard: manualMoveProblem(BoardColumn.DISCOVERED, BoardColumn.DISCARDED, ""),
    forward: manualMoveProblem(BoardColumn.DISCOVERED, BoardColumn.DILIGENCE, ""),
    restore: manualMoveProblem(BoardColumn.DISCARDED, BoardColumn.IN_ANALYSIS, ""),
    same: manualMoveProblem(BoardColumn.WON, BoardColumn.WON, "Again"),
  }).toEqual({
    back: ManualMoveProblem.REASON_REQUIRED,
    backWithReason: null,
    discard: ManualMoveProblem.REASON_REQUIRED,
    forward: null,
    restore: ManualMoveProblem.REASON_REQUIRED,
    same: ManualMoveProblem.SAME_COLUMN,
  });
});

test("holds a card after a move back or out and reads a column from its name", () => {
  expect([
    isHoldingMove(BoardColumn.DILIGENCE, BoardColumn.IN_ANALYSIS),
    isHoldingMove(BoardColumn.DISCOVERED, BoardColumn.DISCARDED),
    isHoldingMove(BoardColumn.IN_ANALYSIS, BoardColumn.DILIGENCE),
  ]).toEqual([true, true, false]);
  expect([boardColumnNamed("won"), boardColumnNamed("nowhere")]).toEqual([BoardColumn.WON, null]);
});
