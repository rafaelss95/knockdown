import { expect, test } from 'vitest';
import type { CardFacts } from '#source/domain/funnel';
import { BidProgressStatus } from '#source/domain/bid';
import { DecisionOutcome } from '#source/domain/decision';
import {
  automaticMove,
  isHoldingMove,
  manualMoveProblem,
  ManualMoveProblem,
  MoveReason,
  movesAskingReason,
  FunnelColumn,
  funnelColumnNamed,
  funnelColumns,
  settleColumn,
} from '#source/domain/funnel';
import { Verdict } from '#source/domain/verdict';

const quiet: CardFacts = {
  bidProgressStatus: null,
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

test('discards an open triage card whose verdict is a loss, but never against the votes', () => {
  const loss = { ...quiet, verdict: Verdict.LOSS };
  expect({
    approved: automaticMove(FunnelColumn.DISCOVERED, {
      ...loss,
      triageOutcome: DecisionOutcome.APPROVED,
    }),
    belowTarget: automaticMove(FunnelColumn.DISCOVERED, {
      ...quiet,
      verdict: Verdict.BELOW_TARGET,
    }),
    inAnalysis: automaticMove(FunnelColumn.IN_ANALYSIS, loss),
    open: automaticMove(FunnelColumn.DISCOVERED, loss),
    worthwhile: automaticMove(FunnelColumn.DISCOVERED, { ...quiet, verdict: Verdict.WORTHWHILE }),
  }).toStrictEqual({
    approved: { reason: MoveReason.TRIAGE_APPROVED, to: FunnelColumn.IN_ANALYSIS },
    belowTarget: null,
    inAnalysis: null,
    open: { reason: MoveReason.VERDICT_LOSS, to: FunnelColumn.DISCARDED },
    worthwhile: { reason: MoveReason.VERDICT_WORTHWHILE, to: FunnelColumn.IN_ANALYSIS },
  });
});

test('brings back a card the verdict discarded once it stops losing money', () => {
  const discarded = { ...quiet, discardReason: MoveReason.VERDICT_LOSS };
  expect({
    belowTarget: settleColumn(FunnelColumn.DISCARDED, {
      ...discarded,
      verdict: Verdict.BELOW_TARGET,
    }),
    byVotes: automaticMove(FunnelColumn.DISCARDED, {
      ...quiet,
      discardReason: MoveReason.TRIAGE_REJECTED,
      verdict: Verdict.WORTHWHILE,
    }),
    incomplete: automaticMove(FunnelColumn.DISCARDED, discarded),
    rejected: automaticMove(FunnelColumn.DISCARDED, {
      ...discarded,
      triageOutcome: DecisionOutcome.REJECTED,
      verdict: Verdict.WORTHWHILE,
    }),
    worthwhile: settleColumn(FunnelColumn.DISCARDED, { ...discarded, verdict: Verdict.WORTHWHILE }),
  }).toStrictEqual({
    belowTarget: {
      column: FunnelColumn.DISCOVERED,
      moves: [{ reason: MoveReason.VERDICT_RECOVERED, to: FunnelColumn.DISCOVERED }],
    },
    byVotes: null,
    incomplete: null,
    rejected: null,
    worthwhile: {
      column: FunnelColumn.IN_ANALYSIS,
      moves: [
        { reason: MoveReason.VERDICT_RECOVERED, to: FunnelColumn.DISCOVERED },
        { reason: MoveReason.VERDICT_WORTHWHILE, to: FunnelColumn.IN_ANALYSIS },
      ],
    },
  });
});

test('lists the columns in funnel order', () => {
  expect(funnelColumns).toStrictEqual([
    FunnelColumn.DISCOVERED,
    FunnelColumn.IN_ANALYSIS,
    FunnelColumn.DILIGENCE,
    FunnelColumn.READY_TO_BID,
    FunnelColumn.BID_PLACED,
    FunnelColumn.WON,
    FunnelColumn.DISCARDED,
  ]);
});

test('moves a card forward when the entry rule of the next column passes', () => {
  expect({
    approved: automaticMove(FunnelColumn.DISCOVERED, ready),
    bidPlaced: automaticMove(FunnelColumn.READY_TO_BID, {
      ...ready,
      bidProgressStatus: BidProgressStatus.PLACED,
    }),
    bidWon: automaticMove(FunnelColumn.BID_PLACED, {
      ...ready,
      bidProgressStatus: BidProgressStatus.WON,
    }),
    documents: automaticMove(FunnelColumn.IN_ANALYSIS, ready),
    readyForBid: automaticMove(FunnelColumn.DILIGENCE, ready),
    rejected: automaticMove(FunnelColumn.DISCOVERED, {
      ...quiet,
      triageOutcome: DecisionOutcome.REJECTED,
    }),
  }).toStrictEqual({
    approved: { reason: MoveReason.TRIAGE_APPROVED, to: FunnelColumn.IN_ANALYSIS },
    bidPlaced: { reason: MoveReason.BID_PLACED, to: FunnelColumn.BID_PLACED },
    bidWon: { reason: MoveReason.BID_WON, to: FunnelColumn.WON },
    documents: { reason: MoveReason.DOCUMENTS_RECORDED, to: FunnelColumn.DILIGENCE },
    readyForBid: { reason: MoveReason.READY_FOR_BID, to: FunnelColumn.READY_TO_BID },
    rejected: { reason: MoveReason.TRIAGE_REJECTED, to: FunnelColumn.DISCARDED },
  });
});

test('keeps a card in place while its next rule fails', () => {
  expect(
    [
      automaticMove(FunnelColumn.DISCOVERED, quiet),
      automaticMove(FunnelColumn.IN_ANALYSIS, { ...ready, hasPropertyRecordLink: false }),
      automaticMove(FunnelColumn.DILIGENCE, { ...ready, criticalTaskCount: 1 }),
      automaticMove(FunnelColumn.READY_TO_BID, ready),
      automaticMove(FunnelColumn.BID_PLACED, {
        ...ready,
        bidProgressStatus: BidProgressStatus.PLACED,
      }),
      automaticMove(FunnelColumn.WON, ready),
      automaticMove(FunnelColumn.DISCARDED, ready),
    ].every((move) => move == null),
  ).toBe(true);
});

test('settles a card through every rule that passes', () => {
  expect(
    settleColumn(FunnelColumn.DISCOVERED, {
      ...ready,
      bidProgressStatus: BidProgressStatus.PLACED,
    }),
  ).toStrictEqual({
    column: FunnelColumn.BID_PLACED,
    moves: [
      { reason: MoveReason.TRIAGE_APPROVED, to: FunnelColumn.IN_ANALYSIS },
      { reason: MoveReason.DOCUMENTS_RECORDED, to: FunnelColumn.DILIGENCE },
      { reason: MoveReason.READY_FOR_BID, to: FunnelColumn.READY_TO_BID },
      { reason: MoveReason.BID_PLACED, to: FunnelColumn.BID_PLACED },
    ],
  });
  expect(settleColumn(FunnelColumn.DISCOVERED, quiet)).toStrictEqual({
    column: FunnelColumn.DISCOVERED,
    moves: [],
  });
});

test('asks for a reason to move back or to discard', () => {
  expect({
    back: manualMoveProblem(FunnelColumn.DILIGENCE, FunnelColumn.IN_ANALYSIS, ' '),
    backWithReason: manualMoveProblem(
      FunnelColumn.DILIGENCE,
      FunnelColumn.IN_ANALYSIS,
      'Notice changed',
    ),
    discard: manualMoveProblem(FunnelColumn.DISCOVERED, FunnelColumn.DISCARDED, ''),
    forward: manualMoveProblem(FunnelColumn.DISCOVERED, FunnelColumn.DILIGENCE, ''),
    restore: manualMoveProblem(FunnelColumn.DISCARDED, FunnelColumn.IN_ANALYSIS, ''),
    same: manualMoveProblem(FunnelColumn.WON, FunnelColumn.WON, 'Again'),
  }).toStrictEqual({
    back: ManualMoveProblem.REASON_REQUIRED,
    backWithReason: null,
    discard: ManualMoveProblem.REASON_REQUIRED,
    forward: null,
    restore: ManualMoveProblem.REASON_REQUIRED,
    same: ManualMoveProblem.SAME_COLUMN,
  });
});

test('holds a card after a move back or out and reads a column from its name', () => {
  expect([
    isHoldingMove(FunnelColumn.DILIGENCE, FunnelColumn.IN_ANALYSIS),
    isHoldingMove(FunnelColumn.DISCOVERED, FunnelColumn.DISCARDED),
    isHoldingMove(FunnelColumn.IN_ANALYSIS, FunnelColumn.DILIGENCE),
  ]).toStrictEqual([true, true, false]);
  expect([funnelColumnNamed('won'), funnelColumnNamed('nowhere')]).toStrictEqual([
    FunnelColumn.WON,
    null,
  ]);
});

test('lists exactly the manual moves that ask for a reason', () => {
  for (const from of funnelColumns) {
    const asking = funnelColumns.filter(
      (to) => manualMoveProblem(from, to, '') === ManualMoveProblem.REASON_REQUIRED,
    );
    expect(movesAskingReason[from].toSorted()).toStrictEqual(asking.toSorted());
  }
});
