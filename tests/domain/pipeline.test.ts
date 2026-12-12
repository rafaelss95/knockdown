import { expect, test } from 'vitest';
import type { CardFacts } from '#source/domain/pipeline';
import { BidProgressStatus } from '#source/domain/bid';
import { DecisionOutcome } from '#source/domain/decision';
import {
  automaticMove,
  isHoldingMove,
  manualMoveProblem,
  ManualMoveProblem,
  MoveReason,
  movesAskingReason,
  PipelineColumn,
  pipelineColumnNamed,
  pipelineColumns,
  settleColumn,
} from '#source/domain/pipeline';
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
    approved: automaticMove(PipelineColumn.DISCOVERED, {
      ...loss,
      triageOutcome: DecisionOutcome.APPROVED,
    }),
    belowTarget: automaticMove(PipelineColumn.DISCOVERED, {
      ...quiet,
      verdict: Verdict.BELOW_TARGET,
    }),
    inAnalysis: automaticMove(PipelineColumn.IN_ANALYSIS, loss),
    open: automaticMove(PipelineColumn.DISCOVERED, loss),
    worthwhile: automaticMove(PipelineColumn.DISCOVERED, { ...quiet, verdict: Verdict.WORTHWHILE }),
  }).toEqual({
    approved: { reason: MoveReason.TRIAGE_APPROVED, to: PipelineColumn.IN_ANALYSIS },
    belowTarget: null,
    inAnalysis: null,
    open: { reason: MoveReason.VERDICT_LOSS, to: PipelineColumn.DISCARDED },
    worthwhile: { reason: MoveReason.VERDICT_WORTHWHILE, to: PipelineColumn.IN_ANALYSIS },
  });
});

test('brings back a card the verdict discarded once it stops losing money', () => {
  const discarded = { ...quiet, discardReason: MoveReason.VERDICT_LOSS };
  expect({
    belowTarget: settleColumn(PipelineColumn.DISCARDED, {
      ...discarded,
      verdict: Verdict.BELOW_TARGET,
    }),
    byVotes: automaticMove(PipelineColumn.DISCARDED, {
      ...quiet,
      discardReason: MoveReason.TRIAGE_REJECTED,
      verdict: Verdict.WORTHWHILE,
    }),
    incomplete: automaticMove(PipelineColumn.DISCARDED, discarded),
    rejected: automaticMove(PipelineColumn.DISCARDED, {
      ...discarded,
      triageOutcome: DecisionOutcome.REJECTED,
      verdict: Verdict.WORTHWHILE,
    }),
    worthwhile: settleColumn(PipelineColumn.DISCARDED, {
      ...discarded,
      verdict: Verdict.WORTHWHILE,
    }),
  }).toEqual({
    belowTarget: {
      column: PipelineColumn.DISCOVERED,
      moves: [{ reason: MoveReason.VERDICT_RECOVERED, to: PipelineColumn.DISCOVERED }],
    },
    byVotes: null,
    incomplete: null,
    rejected: null,
    worthwhile: {
      column: PipelineColumn.IN_ANALYSIS,
      moves: [
        { reason: MoveReason.VERDICT_RECOVERED, to: PipelineColumn.DISCOVERED },
        { reason: MoveReason.VERDICT_WORTHWHILE, to: PipelineColumn.IN_ANALYSIS },
      ],
    },
  });
});

test('lists the columns in pipeline order', () => {
  expect(pipelineColumns).toEqual([
    PipelineColumn.DISCOVERED,
    PipelineColumn.IN_ANALYSIS,
    PipelineColumn.DILIGENCE,
    PipelineColumn.READY_TO_BID,
    PipelineColumn.BID_PLACED,
    PipelineColumn.WON,
    PipelineColumn.DISCARDED,
  ]);
});

test('moves a card forward when the entry rule of the next column passes', () => {
  expect({
    approved: automaticMove(PipelineColumn.DISCOVERED, ready),
    bidPlaced: automaticMove(PipelineColumn.READY_TO_BID, {
      ...ready,
      bidProgressStatus: BidProgressStatus.PLACED,
    }),
    bidWon: automaticMove(PipelineColumn.BID_PLACED, {
      ...ready,
      bidProgressStatus: BidProgressStatus.WON,
    }),
    documents: automaticMove(PipelineColumn.IN_ANALYSIS, ready),
    readyForBid: automaticMove(PipelineColumn.DILIGENCE, ready),
    rejected: automaticMove(PipelineColumn.DISCOVERED, {
      ...quiet,
      triageOutcome: DecisionOutcome.REJECTED,
    }),
  }).toEqual({
    approved: { reason: MoveReason.TRIAGE_APPROVED, to: PipelineColumn.IN_ANALYSIS },
    bidPlaced: { reason: MoveReason.BID_PLACED, to: PipelineColumn.BID_PLACED },
    bidWon: { reason: MoveReason.BID_WON, to: PipelineColumn.WON },
    documents: { reason: MoveReason.DOCUMENTS_RECORDED, to: PipelineColumn.DILIGENCE },
    readyForBid: { reason: MoveReason.READY_FOR_BID, to: PipelineColumn.READY_TO_BID },
    rejected: { reason: MoveReason.TRIAGE_REJECTED, to: PipelineColumn.DISCARDED },
  });
});

test('keeps a card in place while its next rule fails', () => {
  expect(
    [
      automaticMove(PipelineColumn.DISCOVERED, quiet),
      automaticMove(PipelineColumn.IN_ANALYSIS, { ...ready, hasPropertyRecordLink: false }),
      automaticMove(PipelineColumn.DILIGENCE, { ...ready, criticalTaskCount: 1 }),
      automaticMove(PipelineColumn.READY_TO_BID, ready),
      automaticMove(PipelineColumn.BID_PLACED, {
        ...ready,
        bidProgressStatus: BidProgressStatus.PLACED,
      }),
      automaticMove(PipelineColumn.WON, ready),
      automaticMove(PipelineColumn.DISCARDED, ready),
    ].every((move) => move == null),
  ).toBe(true);
});

test('settles a card through every rule that passes', () => {
  expect(
    settleColumn(PipelineColumn.DISCOVERED, {
      ...ready,
      bidProgressStatus: BidProgressStatus.PLACED,
    }),
  ).toEqual({
    column: PipelineColumn.BID_PLACED,
    moves: [
      { reason: MoveReason.TRIAGE_APPROVED, to: PipelineColumn.IN_ANALYSIS },
      { reason: MoveReason.DOCUMENTS_RECORDED, to: PipelineColumn.DILIGENCE },
      { reason: MoveReason.READY_FOR_BID, to: PipelineColumn.READY_TO_BID },
      { reason: MoveReason.BID_PLACED, to: PipelineColumn.BID_PLACED },
    ],
  });
  expect(settleColumn(PipelineColumn.DISCOVERED, quiet)).toEqual({
    column: PipelineColumn.DISCOVERED,
    moves: [],
  });
});

test('asks for a reason to move back or to discard', () => {
  expect({
    back: manualMoveProblem(PipelineColumn.DILIGENCE, PipelineColumn.IN_ANALYSIS, ' '),
    backWithReason: manualMoveProblem(
      PipelineColumn.DILIGENCE,
      PipelineColumn.IN_ANALYSIS,
      'Notice changed',
    ),
    discard: manualMoveProblem(PipelineColumn.DISCOVERED, PipelineColumn.DISCARDED, ''),
    forward: manualMoveProblem(PipelineColumn.DISCOVERED, PipelineColumn.DILIGENCE, ''),
    restore: manualMoveProblem(PipelineColumn.DISCARDED, PipelineColumn.IN_ANALYSIS, ''),
    same: manualMoveProblem(PipelineColumn.WON, PipelineColumn.WON, 'Again'),
  }).toEqual({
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
    isHoldingMove(PipelineColumn.DILIGENCE, PipelineColumn.IN_ANALYSIS),
    isHoldingMove(PipelineColumn.DISCOVERED, PipelineColumn.DISCARDED),
    isHoldingMove(PipelineColumn.IN_ANALYSIS, PipelineColumn.DILIGENCE),
  ]).toEqual([true, true, false]);
  expect([pipelineColumnNamed('won'), pipelineColumnNamed('nowhere')]).toEqual([
    PipelineColumn.WON,
    null,
  ]);
});

test('lists exactly the manual moves that ask for a reason', () => {
  for (const from of pipelineColumns) {
    const asking = pipelineColumns.filter(
      (to) => manualMoveProblem(from, to, '') === ManualMoveProblem.REASON_REQUIRED,
    );
    expect(movesAskingReason[from].toSorted()).toEqual(asking.toSorted());
  }
});
