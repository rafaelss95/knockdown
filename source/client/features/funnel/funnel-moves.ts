import { useEffect, useMemo, useState } from 'react';
import type { CardDrag } from '#source/client/features/funnel/card-drag';
import type { FunnelLot } from '#source/contract/shared';
import { moveCard } from '#source/client/api/lots';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { useAskedValues } from '#source/client/design-system/window-route';
import { enumValue } from '#source/client/enums';
import { useCardDrag } from '#source/client/features/funnel/card-drag';
import { contentKey } from '#source/client/keys';
import { lotTitle } from '#source/client/lot-summary';
import { Store } from '#source/client/store';
import { funnelRuleLabel } from '#source/client/texts/group-labels';
import { movedText } from '#source/client/texts/selection-texts';
import { WindowName } from '#source/contract/app-addresses';
import { movesAskingReason, FunnelColumn } from '#source/domain/funnel';

export const funnelLanes = [
  {
    columns: [FunnelColumn.DISCOVERED],
    label: copy.funnel.laneTriage,
    note: funnelRuleLabel(FunnelColumn.DISCOVERED),
    target: FunnelColumn.DISCOVERED,
  },
  {
    columns: [FunnelColumn.IN_ANALYSIS, FunnelColumn.DILIGENCE],
    label: copy.funnel.laneAnalysis,
    note: copy.funnel.laneAnalysisNote,
    target: FunnelColumn.IN_ANALYSIS,
  },
  {
    columns: [FunnelColumn.READY_TO_BID],
    label: copy.funnel.laneReady,
    note: funnelRuleLabel(FunnelColumn.READY_TO_BID),
    target: FunnelColumn.READY_TO_BID,
  },
  {
    columns: [FunnelColumn.BID_PLACED, FunnelColumn.WON],
    label: copy.funnel.laneBid,
    note: copy.funnel.laneBidNote,
    target: FunnelColumn.BID_PLACED,
  },
] as const satisfies ReadonlyArray<FunnelLane>;
const restingBoard: BoardView = {
  busyId: null,
  chooserId: null,
  movedId: null,
  pending: null,
  problems: null,
};

function laneTargetOf(column: FunnelColumn): FunnelColumn {
  const lane = funnelLanes.find(({ columns }) => columns.some((each) => each === column));
  return lane?.target ?? column;
}

export function useFunnelMoves(
  groupId: string,
  items: ReadonlyArray<FunnelLot>,
  onMoved: () => void,
): FunnelMoves {
  const [loaded, setLoaded] = useState<LoadedLots>({ lots: items, source: items });
  const [placements, setPlacements] = useState<Placements>(new Map());
  const [announcement, setAnnouncement] = useState('');
  const asked = useAskedValues(WindowName.MOVE_REASON);
  const [view] = useState(() => new Store({ ...restingBoard, pending: askedMove(asked, items) }));
  if (loaded.source !== items) {
    setLoaded({ lots: keptLots(loaded.lots, items), source: items });
    setPlacements(waitingPlacements);
  }
  const lanes = useMemo(() => cardsByLane(loaded.lots, placements), [loaded.lots, placements]);
  const board = useMemo(
    () => funnelBoard({ groupId, onMoved, setAnnouncement, setPlacements, view }),
    [groupId, onMoved, view],
  );
  const drag = useCardDrag((opportunityId, column) => {
    const card = cardOf([...lanes.values()].flat(), opportunityId);
    if (card == null || laneTargetOf(card.column) === column) {
      return;
    }
    board.request(card, column);
  });
  useEffect(() => {
    const { draggedId } = drag.view.current();
    if (draggedId != null && cardOf([...lanes.values()].flat(), draggedId) == null) {
      drag.cancel();
    }
  }, [drag, lanes]);
  return { announcement, board, drag, lanes };
}

function askedMove(
  asked: ReadonlyArray<string> | null,
  items: ReadonlyArray<FunnelLot>,
): PendingMove | null {
  const [opportunityId, column = ''] = asked ?? [];
  const item = items.find(({ opportunity }) => opportunity.id === opportunityId);
  const to = enumValue(Object.values(FunnelColumn), column);
  if (item == null || to == null) {
    return null;
  }
  const from = item.opportunity.funnelColumn;
  const isAsking = movesAskingReason[from].some((each) => each === to);
  return isAsking ? { card: { column: from, item }, to } : null;
}

function funnelBoard(context: BoardContext): FunnelBoard {
  const { groupId, view } = context;
  const change = (changed: Partial<BoardView>): void => {
    changeBoard(view, changed);
  };
  const move: FunnelBoard['move'] = (card, to, reason) =>
    moveOnBoard(context, { card, to }, reason);
  return {
    choose: (opportunityId): void => {
      const isOpen = view.current().chooserId === opportunityId;
      change({ chooserId: isOpen ? null : opportunityId, pending: null, problems: null });
    },
    closeChooser: (opportunityId): void => {
      if (view.current().chooserId === opportunityId) {
        change({ chooserId: null });
      }
    },
    closeReason: (): void => {
      change({ pending: null, problems: null });
    },
    groupId,
    move,
    request: (card, to): void => {
      const isAsking = movesAskingReason[card.column].some((column) => column === to);
      if (!isAsking) {
        move(card, to, '').catch(reportError);
        return;
      }
      change({ chooserId: null, pending: { card, to }, problems: null });
    },
    view,
  };
}

function changeBoard(view: Store<BoardView>, changed: Partial<BoardView>): void {
  view.change({ ...view.current(), ...changed });
}

async function moveOnBoard(
  { onMoved, setAnnouncement, setPlacements, view }: BoardContext,
  { card, to }: PendingMove,
  reason: string,
): Promise<void> {
  const { id: opportunityId, lot } = card.item.opportunity;
  const isAsked = view.current().pending?.card.item.opportunity.id === opportunityId;
  const waiting: Placement = { column: to, isWaiting: true };
  changeBoard(view, {
    busyId: opportunityId,
    chooserId: null,
    movedId: opportunityId,
    problems: null,
  });
  if (!isAsked) {
    setPlacements((current) => withWaiting(current, opportunityId, waiting));
  }
  try {
    const moved = await moveCard(opportunityId, { reason, to });
    const column = moved.opportunity.funnelColumn;
    changeBoard(view, { pending: null });
    setPlacements((current) => withAnswer(current, opportunityId, { column, waiting }));
    setAnnouncement(movedText(lotTitle(lot), column));
    onMoved();
  } catch (error) {
    setPlacements((current) => withoutWaiting(current, opportunityId, waiting));
    changeBoard(view, { problems: { opportunityId, problems: problemsOf(error) } });
  } finally {
    changeBoard(view, { busyId: null });
  }
}

function keptLots(
  earlier: ReadonlyArray<FunnelLot>,
  lots: ReadonlyArray<FunnelLot>,
): ReadonlyArray<FunnelLot> {
  const earlierByKey = new Map(earlier.map((lot) => [contentKey(lot), lot]));
  return lots.map((lot) => earlierByKey.get(contentKey(lot)) ?? lot);
}

function waitingPlacements(placements: Placements): Placements {
  return new Map(
    [...placements].map(([opportunityId, placed]) => [
      opportunityId,
      placed.filter((each) => each.isWaiting),
    ]),
  );
}

function withWaiting(
  placements: Placements,
  opportunityId: string,
  waiting: Placement,
): Placements {
  return new Map(placements).set(opportunityId, [
    ...(placements.get(opportunityId) ?? []),
    waiting,
  ]);
}

function withAnswer(placements: Placements, opportunityId: string, answer: MoveAnswer): Placements {
  const placed = placements.get(opportunityId) ?? [];
  const later = placed.includes(answer.waiting)
    ? placed.slice(placed.indexOf(answer.waiting) + 1)
    : [];
  return new Map(placements).set(opportunityId, [
    { column: answer.column, isWaiting: false },
    ...later,
  ]);
}

function withoutWaiting(
  placements: Placements,
  opportunityId: string,
  waiting: Placement,
): Placements {
  const placed = placements.get(opportunityId) ?? [];
  return new Map(placements).set(
    opportunityId,
    placed.filter((each) => each !== waiting),
  );
}

function cardsByLane(lots: ReadonlyArray<FunnelLot>, placements: Placements): FunnelMoves['lanes'] {
  const cards = lots.map((item) => ({
    column: placements.get(item.opportunity.id)?.at(-1)?.column ?? item.opportunity.funnelColumn,
    item,
  }));
  const cardsOf = (columns: ReadonlyArray<FunnelColumn>): ReadonlyArray<LaneCard> =>
    columns.flatMap((column) => cards.filter((card) => card.column === column));
  return new Map([
    ...funnelLanes.map((lane) => [lane.target, cardsOf(lane.columns)] as const),
    [FunnelColumn.DISCARDED, cardsOf([FunnelColumn.DISCARDED])],
  ]);
}

export function cardsIn(
  lanes: FunnelMoves['lanes'],
  target: FunnelColumn,
): ReadonlyArray<LaneCard> {
  return lanes.get(target) ?? [];
}

export function cardOf(
  cards: ReadonlyArray<LaneCard>,
  opportunityId: string | null,
): LaneCard | null {
  return cards.find((card) => card.item.opportunity.id === opportunityId) ?? null;
}

type BoardContext = {
  groupId: string;
  onMoved: () => void;
  setAnnouncement: (text: string) => void;
  setPlacements: (change: (current: Placements) => Placements) => void;
  view: Store<BoardView>;
};

export type BoardView = {
  busyId: string | null;
  chooserId: string | null;
  movedId: string | null;
  pending: PendingMove | null;
  problems: CardProblems | null;
};

type CardProblems = { opportunityId: string; problems: ReadonlyArray<string> };

export type FunnelBoard = {
  choose: (opportunityId: string) => void;
  closeChooser: (opportunityId: string) => void;
  closeReason: () => void;
  groupId: string;
  move: (card: LaneCard, to: FunnelColumn, reason: string) => Promise<void>;
  request: (card: LaneCard, to: FunnelColumn) => void;
  view: Store<BoardView>;
};

export type FunnelLane = {
  columns: ReadonlyArray<FunnelColumn>;
  label: string;
  note: string;
  target: FunnelColumn;
};

export type FunnelMoves = {
  announcement: string;
  board: FunnelBoard;
  drag: CardDrag;
  lanes: ReadonlyMap<FunnelColumn, ReadonlyArray<LaneCard>>;
};

export type LaneCard = { column: FunnelColumn; item: FunnelLot };

type LoadedLots = { lots: ReadonlyArray<FunnelLot>; source: ReadonlyArray<FunnelLot> };

type MoveAnswer = { column: FunnelColumn; waiting: Placement };

export type PendingMove = { card: LaneCard; to: FunnelColumn };

type Placement = { column: FunnelColumn; isWaiting: boolean };

type Placements = ReadonlyMap<string, ReadonlyArray<Placement>>;
