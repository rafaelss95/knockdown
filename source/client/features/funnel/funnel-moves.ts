import { useMemo, useState } from 'react';
import type { CardDrag } from '#source/client/features/funnel/card-drag';
import type { FunnelLot } from '#source/contract/shared';
import { moveCard } from '#source/client/api/lots';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { useCardDrag } from '#source/client/features/funnel/card-drag';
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
  chooser: null,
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

export function useFunnelMoves(items: readonly FunnelLot[], onMoved: () => void): FunnelMoves {
  const [placedColumns, setPlacedColumns] = useState<ReadonlyMap<string, FunnelColumn>>(new Map());
  const [announcement, setAnnouncement] = useState('');
  const view = useMemo(() => new Store(restingBoard), []);
  const lanes = useMemo(() => cardsByLane(items, placedColumns), [items, placedColumns]);
  const board = useMemo((): FunnelBoard => {
    const change = (changed: Partial<BoardView>): void => {
      view.change({ ...view.current(), ...changed });
    };
    const place = (opportunityId: string, column: FunnelColumn | null): void => {
      setPlacedColumns((columns) => {
        const next = new Map(columns);
        if (column == null) {
          next.delete(opportunityId);
          return next;
        }
        next.set(opportunityId, column);
        return next;
      });
    };
    const move = async (card: LaneCard, to: FunnelColumn, reason: string): Promise<void> => {
      const { id: opportunityId, funnelColumn, lot } = card.item.opportunity;
      const isAsked = view.current().pending?.card.item.opportunity.id === opportunityId;
      const previous = card.column === funnelColumn ? null : card.column;
      change({ busyId: opportunityId, chooser: null, movedId: opportunityId, problems: null });
      if (!isAsked) {
        place(opportunityId, to);
      }
      try {
        const moved = await moveCard(opportunityId, { reason, to });
        const column = moved.opportunity.funnelColumn;
        change({ pending: null });
        place(opportunityId, column);
        setAnnouncement(movedText(lotTitle(lot), column));
        onMoved();
      } catch (error) {
        place(opportunityId, previous);
        change({ problems: { opportunityId, problems: problemsOf(error) } });
      } finally {
        change({ busyId: null });
      }
    };
    return {
      choose: (opportunityId, anchor) => {
        const isOpen = view.current().chooser?.opportunityId === opportunityId;
        change({
          chooser: isOpen ? null : { anchor, opportunityId },
          pending: null,
          problems: null,
        });
      },
      closeChooser: (opportunityId) => {
        if (view.current().chooser?.opportunityId === opportunityId) {
          change({ chooser: null });
        }
      },
      closeReason: () => {
        change({ pending: null, problems: null });
      },
      move,
      request: (card, to) => {
        const isAsking = movesAskingReason[card.column].some((column) => column === to);
        if (!isAsking) {
          void move(card, to, '');
          return;
        }
        change({ chooser: null, pending: { card, to }, problems: null });
      },
      view,
    };
  }, [onMoved, view]);
  const drag = useCardDrag((opportunityId, column) => {
    const card = cardOf([...lanes.values()].flat(), opportunityId);
    if (card == null || laneOf(card.column).target === column) {
      return;
    }
    board.request(card, column);
  });
  return { announcement, board, drag, lanes };
}

function cardsByLane(
  items: readonly FunnelLot[],
  placedColumns: ReadonlyMap<string, FunnelColumn>,
): FunnelMoves['lanes'] {
  const cards = items.map((item) => ({
    column: placedColumns.get(item.opportunity.id) ?? item.opportunity.funnelColumn,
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
  choose: (opportunityId: string, anchor: HTMLElement | null) => void;
  closeChooser: (opportunityId: string) => void;
  closeReason: () => void;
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
  chooser: MoveChooser | null;
  movedId: string | null;
  pending: PendingMove | null;
  problems: CardProblems | null;
};

type CardProblems = { opportunityId: string; problems: readonly string[] };

type MoveChooser = { anchor: HTMLElement | null; opportunityId: string };

type PendingMove = { card: LaneCard; to: FunnelColumn };
