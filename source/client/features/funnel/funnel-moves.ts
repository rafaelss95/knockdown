import { useEffect, useMemo, useState } from 'react';
import type { CardDrag } from '#source/client/features/funnel/card-drag';
import type { FunnelLot } from '#source/contract/shared';
import { moveCard } from '#source/client/api/lots';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { useCardDrag } from '#source/client/features/funnel/card-drag';
import { contentKey } from '#source/client/keys';
import { lotTitle } from '#source/client/lot-summary';
import { Store } from '#source/client/store';
import { funnelRuleLabel } from '#source/client/texts/group-labels';
import { movedText } from '#source/client/texts/sentences';
import { movesAskingReason, FunnelColumn } from '#source/domain/funnel';

export const funnelLanes: readonly FunnelLane[] = [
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
];
const restingBoard: BoardView = {
  busyId: null,
  chooserId: null,
  movedId: null,
  pending: null,
  problems: null,
};
const discardedLane: FunnelLane = {
  columns: [FunnelColumn.DISCARDED],
  label: copy.funnel.discardedLots,
  note: funnelRuleLabel(FunnelColumn.DISCARDED),
  target: FunnelColumn.DISCARDED,
};

function laneOf(column: FunnelColumn): FunnelLane {
  return funnelLanes.find((lane) => lane.columns.includes(column)) ?? discardedLane;
}

export function useFunnelMoves(
  groupId: string,
  items: readonly FunnelLot[],
  onMoved: () => void,
): FunnelMoves {
  const [loaded, setLoaded] = useState<LoadedLots>({ lots: items, source: items });
  const [placements, setPlacements] = useState<Placements>(new Map());
  const [announcement, setAnnouncement] = useState('');
  const view = useMemo(() => new Store(restingBoard), []);
  if (loaded.source !== items) {
    setLoaded({ lots: keptLots(loaded.lots, items), source: items });
    setPlacements(waitingPlacements);
  }
  const lanes = useMemo(() => cardsByLane(loaded.lots, placements), [loaded.lots, placements]);
  const board = useMemo((): FunnelBoard => {
    const change = (changed: Partial<BoardView>): void => {
      view.change({ ...view.current(), ...changed });
    };
    const move = async (card: LaneCard, to: FunnelColumn, reason: string): Promise<void> => {
      const { id: opportunityId, lot } = card.item.opportunity;
      const isAsked = view.current().pending?.card.item.opportunity.id === opportunityId;
      const waiting: Placement = { column: to, isWaiting: true };
      change({ busyId: opportunityId, chooserId: null, movedId: opportunityId, problems: null });
      if (!isAsked) {
        setPlacements((current) => withWaiting(current, opportunityId, waiting));
      }
      try {
        const moved = await moveCard(opportunityId, { reason, to });
        const column = moved.opportunity.funnelColumn;
        change({ pending: null });
        setPlacements((current) => withAnswer(current, opportunityId, { column, waiting }));
        setAnnouncement(movedText(lotTitle(lot), column));
        onMoved();
      } catch (error) {
        setPlacements((current) => withoutWaiting(current, opportunityId, waiting));
        change({ problems: { opportunityId, problems: problemsOf(error) } });
      } finally {
        change({ busyId: null });
      }
    };
    return {
      choose: (opportunityId) => {
        const isOpen = view.current().chooserId === opportunityId;
        change({ chooserId: isOpen ? null : opportunityId, pending: null, problems: null });
      },
      closeChooser: (opportunityId) => {
        if (view.current().chooserId === opportunityId) {
          change({ chooserId: null });
        }
      },
      closeReason: () => {
        change({ pending: null, problems: null });
      },
      groupId,
      move,
      request: (card, to) => {
        const isAsking = movesAskingReason[card.column].some((column) => column === to);
        if (!isAsking) {
          void move(card, to, '');
          return;
        }
        change({ chooserId: null, pending: { card, to }, problems: null });
      },
      view,
    };
  }, [groupId, onMoved, view]);
  const drag = useCardDrag((opportunityId, column) => {
    const card = cardOf([...lanes.values()].flat(), opportunityId);
    if (card == null || laneOf(card.column).target === column) {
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

function keptLots(earlier: readonly FunnelLot[], lots: readonly FunnelLot[]): readonly FunnelLot[] {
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

function cardsByLane(lots: readonly FunnelLot[], placements: Placements): FunnelMoves['lanes'] {
  const cards = lots.map((item) => ({
    column: placements.get(item.opportunity.id)?.at(-1)?.column ?? item.opportunity.funnelColumn,
    item,
  }));
  return new Map(
    [...funnelLanes, discardedLane].map((lane) => [
      lane.target,
      lane.columns.flatMap((column) => cards.filter((card) => card.column === column)),
    ]),
  );
}

export function cardsIn(lanes: FunnelMoves['lanes'], target: FunnelColumn): readonly LaneCard[] {
  return lanes.get(target) ?? [];
}

export function cardOf(cards: readonly LaneCard[], opportunityId: string | null): LaneCard | null {
  return cards.find((card) => card.item.opportunity.id === opportunityId) ?? null;
}

export type FunnelLane = {
  columns: readonly FunnelColumn[];
  label: string;
  note: string;
  target: FunnelColumn;
};

export type LaneCard = { column: FunnelColumn; item: FunnelLot };

export type FunnelBoard = {
  choose: (opportunityId: string) => void;
  closeChooser: (opportunityId: string) => void;
  closeReason: () => void;
  groupId: string;
  move: (card: LaneCard, to: FunnelColumn, reason: string) => Promise<void>;
  request: (card: LaneCard, to: FunnelColumn) => void;
  view: Store<BoardView>;
};

export type FunnelMoves = {
  announcement: string;
  board: FunnelBoard;
  drag: CardDrag;
  lanes: ReadonlyMap<FunnelColumn, readonly LaneCard[]>;
};

export type BoardView = {
  busyId: string | null;
  chooserId: string | null;
  movedId: string | null;
  pending: PendingMove | null;
  problems: CardProblems | null;
};

type LoadedLots = { lots: readonly FunnelLot[]; source: readonly FunnelLot[] };

type Placement = { column: FunnelColumn; isWaiting: boolean };

type Placements = ReadonlyMap<string, readonly Placement[]>;

type MoveAnswer = { column: FunnelColumn; waiting: Placement };

type CardProblems = { opportunityId: string; problems: readonly string[] };

type PendingMove = { card: LaneCard; to: FunnelColumn };
