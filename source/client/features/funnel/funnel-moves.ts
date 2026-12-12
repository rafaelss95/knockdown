import { useState } from 'react';
import type { CardDrag } from '#source/client/features/funnel/card-drag';
import type { OpportunityListItem } from '#source/contract/shared';
import { moveCard } from '#source/client/api/lots';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { useCardDrag } from '#source/client/features/funnel/card-drag';
import { lotTitle } from '#source/client/lot-summary';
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
  items: readonly OpportunityListItem[],
  onMoved: () => void,
): FunnelMoves {
  const [placedColumns, setPlacedColumns] = useState<ReadonlyMap<string, FunnelColumn>>(new Map());
  const [pending, setPending] = useState<PendingMove | null>(null);
  const [chooserId, setChooserId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [arrivedId, setArrivedId] = useState<string | null>(null);
  const [problems, setProblems] = useState<CardProblems | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const columnOf = (item: OpportunityListItem): FunnelColumn =>
    placedColumns.get(item.opportunity.id) ?? item.opportunity.funnelColumn;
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
  const move = async (
    item: OpportunityListItem,
    to: FunnelColumn,
    reason: string,
  ): Promise<void> => {
    const opportunityId = item.opportunity.id;
    const isAsked = pending?.opportunityId === opportunityId;
    const previous = placedColumns.get(opportunityId) ?? null;
    setProblems(null);
    setChooserId(null);
    setBusyId(opportunityId);
    if (!isAsked) {
      place(opportunityId, to);
      setArrivedId(opportunityId);
    }
    try {
      const view = await moveCard(opportunityId, { reason, to });
      const column = view.opportunity.funnelColumn;
      setPending(null);
      setArrivedId(opportunityId);
      place(opportunityId, column);
      setAnnouncement(movedText(lotTitle(item.opportunity.lot), column));
      onMoved();
    } catch (error) {
      place(opportunityId, previous);
      setArrivedId(null);
      setProblems({ opportunityId, problems: problemsOf(error) });
    } finally {
      setBusyId(null);
    }
  };
  const request = (item: OpportunityListItem, to: FunnelColumn): void => {
    const isAsking = movesAskingReason[columnOf(item)].some((column) => column === to);
    if (!isAsking) {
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

export type FunnelLane = {
  columns: readonly FunnelColumn[];
  label: string;
  note: string;
  target: FunnelColumn;
};

export type FunnelMoves = {
  announcement: () => string;
  arrivedId: () => string | null;
  busyId: () => string | null;
  chooserId: () => string | null;
  closeChooser: () => void;
  closeReason: () => void;
  columnOf: (item: OpportunityListItem) => FunnelColumn;
  drag: CardDrag;
  isDropTarget: (column: FunnelColumn, laneColumns: readonly FunnelColumn[]) => boolean;
  itemsIn: (column: FunnelColumn) => readonly OpportunityListItem[];
  move: (item: OpportunityListItem, to: FunnelColumn, reason: string) => Promise<void>;
  pending: () => PendingMove | null;
  problemsOf: (opportunityId: string) => readonly string[];
  request: (item: OpportunityListItem, to: FunnelColumn) => void;
  toggleChooser: (opportunityId: string) => void;
};

type CardProblems = { opportunityId: string; problems: readonly string[] };

type PendingMove = { opportunityId: string; to: FunnelColumn };
