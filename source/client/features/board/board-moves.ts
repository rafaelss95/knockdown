import { useState } from 'react';
import type { CardDrag } from '#source/client/features/board/card-drag.ts';
import type { OpportunityListItem } from '#source/contract/shared.ts';
import { moveCard } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { boardRuleLabel, copy, movedText } from '#source/client/copy.ts';
import { useCardDrag } from '#source/client/features/board/card-drag.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { BoardColumn, manualMoveProblem } from '#source/domain/board.ts';

export const boardLanes: readonly BoardLane[] = [
  {
    columns: [BoardColumn.DISCOVERED],
    label: copy.laneTriage,
    note: boardRuleLabel(BoardColumn.DISCOVERED),
    target: BoardColumn.DISCOVERED,
  },
  {
    columns: [BoardColumn.IN_ANALYSIS, BoardColumn.DILIGENCE],
    label: copy.laneAnalysis,
    note: copy.laneAnalysisNote,
    target: BoardColumn.IN_ANALYSIS,
  },
  {
    columns: [BoardColumn.READY_TO_BID],
    label: copy.laneReady,
    note: boardRuleLabel(BoardColumn.READY_TO_BID),
    target: BoardColumn.READY_TO_BID,
  },
  {
    columns: [BoardColumn.BID_PLACED, BoardColumn.WON],
    label: copy.laneBid,
    note: copy.laneBidNote,
    target: BoardColumn.BID_PLACED,
  },
];
const discardedLane: BoardLane = {
  columns: [BoardColumn.DISCARDED],
  label: copy.discardedLots,
  note: boardRuleLabel(BoardColumn.DISCARDED),
  target: BoardColumn.DISCARDED,
};

function laneOf(column: BoardColumn): BoardLane {
  return boardLanes.find((lane) => lane.columns.includes(column)) ?? discardedLane;
}

export function useBoardMoves(items: readonly OpportunityListItem[]): BoardMoves {
  const [placedColumns, setPlacedColumns] = useState<ReadonlyMap<string, BoardColumn>>(new Map());
  const [pending, setPending] = useState<PendingMove | null>(null);
  const [chooserId, setChooserId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [arrivedId, setArrivedId] = useState<string | null>(null);
  const [problems, setProblems] = useState<CardProblems | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const columnOf = (item: OpportunityListItem): BoardColumn =>
    placedColumns.get(item.opportunity.id) ?? item.opportunity.boardColumn;
  const place = (opportunityId: string, column: BoardColumn | null): void => {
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
  const move = async (
    item: OpportunityListItem,
    to: BoardColumn,
    reason: string,
  ): Promise<void> => {
    const opportunityId = item.opportunity.id;
    const problem = manualMoveProblem(columnOf(item), to, reason);
    if (problem != null) {
      setProblems({ opportunityId, problems: [problem] });
      return;
    }
    const previous = placedColumns.get(opportunityId) ?? null;
    setProblems(null);
    setPending(null);
    setChooserId(null);
    setBusyId(opportunityId);
    place(opportunityId, to);
    setArrivedId(opportunityId);
    try {
      const view = await moveCard(opportunityId, { reason, to });
      const column = view.opportunity.boardColumn;
      place(opportunityId, column);
      setAnnouncement(movedText(lotTitle(item.opportunity.lot), column));
    } catch (error) {
      place(opportunityId, previous);
      setArrivedId(null);
      setProblems({ opportunityId, problems: problemsOf(error) });
    } finally {
      setBusyId(null);
    }
  };
  const request = (item: OpportunityListItem, to: BoardColumn): void => {
    const problem = manualMoveProblem(columnOf(item), to, '');
    if (problem == null) {
      void move(item, to, '');
      return;
    }
    setChooserId(null);
    setProblems(null);
    setPending({ opportunityId: item.opportunity.id, to });
  };
  const drag = useCardDrag((opportunityId, column) => {
    const item = items.find((each) => each.opportunity.id === opportunityId);
    if (item == null || laneOf(columnOf(item)).target === column) {
      return;
    }
    request(item, column);
  });
  return {
    announcement: () => announcement,
    arrivedId: () => arrivedId,
    busyId: () => busyId,
    chooserId: () => chooserId,
    closeChooser: () => {
      setChooserId(null);
    },
    closeReason: () => {
      setPending(null);
      setProblems(null);
    },
    columnOf,
    drag,
    isDropTarget: (column, laneColumns) => {
      const opportunityId = drag.draggedId();
      const item = items.find((each) => each.opportunity.id === opportunityId);
      return item != null && drag.target() === column && !laneColumns.includes(columnOf(item));
    },
    itemsIn: (column) => items.filter((item) => columnOf(item) === column),
    move,
    pending: () => pending,
    problemsOf: (opportunityId) => {
      const shown = problems;
      return shown?.opportunityId === opportunityId ? shown.problems : [];
    },
    request,
    toggleChooser: (opportunityId) => {
      setPending(null);
      setProblems(null);
      setChooserId((current) => (current === opportunityId ? null : opportunityId));
    },
  };
}

export type BoardLane = {
  columns: readonly BoardColumn[];
  label: string;
  note: string;
  target: BoardColumn;
};

export type BoardMoves = {
  announcement: () => string;
  arrivedId: () => string | null;
  busyId: () => string | null;
  chooserId: () => string | null;
  closeChooser: () => void;
  closeReason: () => void;
  columnOf: (item: OpportunityListItem) => BoardColumn;
  drag: CardDrag;
  isDropTarget: (column: BoardColumn, laneColumns: readonly BoardColumn[]) => boolean;
  itemsIn: (column: BoardColumn) => readonly OpportunityListItem[];
  move: (item: OpportunityListItem, to: BoardColumn, reason: string) => Promise<void>;
  pending: () => PendingMove | null;
  problemsOf: (opportunityId: string) => readonly string[];
  request: (item: OpportunityListItem, to: BoardColumn) => void;
  toggleChooser: (opportunityId: string) => void;
};

type CardProblems = {
  opportunityId: string;
  problems: readonly string[];
};

type PendingMove = {
  opportunityId: string;
  to: BoardColumn;
};
