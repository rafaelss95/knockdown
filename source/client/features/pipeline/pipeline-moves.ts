import { useState } from 'react';
import type { CardDrag } from '#source/client/features/pipeline/card-drag';
import type { OpportunityListItem } from '#source/contract/shared';
import { moveCard } from '#source/client/api/lots';
import { problemsOf } from '#source/client/api/transport';
import { pipelineRuleLabel, copy, movedText } from '#source/client/copy';
import { useCardDrag } from '#source/client/features/pipeline/card-drag';
import { lotTitle } from '#source/client/lot-summary';
import { movesAskingReason, PipelineColumn } from '#source/domain/pipeline';

export const pipelineLanes: readonly PipelineLane[] = [
  {
    columns: [PipelineColumn.DISCOVERED],
    label: copy.pipeline.laneTriage,
    note: pipelineRuleLabel(PipelineColumn.DISCOVERED),
    target: PipelineColumn.DISCOVERED,
  },
  {
    columns: [PipelineColumn.IN_ANALYSIS, PipelineColumn.DILIGENCE],
    label: copy.pipeline.laneAnalysis,
    note: copy.pipeline.laneAnalysisNote,
    target: PipelineColumn.IN_ANALYSIS,
  },
  {
    columns: [PipelineColumn.READY_TO_BID],
    label: copy.pipeline.laneReady,
    note: pipelineRuleLabel(PipelineColumn.READY_TO_BID),
    target: PipelineColumn.READY_TO_BID,
  },
  {
    columns: [PipelineColumn.BID_PLACED, PipelineColumn.WON],
    label: copy.pipeline.laneBid,
    note: copy.pipeline.laneBidNote,
    target: PipelineColumn.BID_PLACED,
  },
];
const discardedLane: PipelineLane = {
  columns: [PipelineColumn.DISCARDED],
  label: copy.pipeline.discardedLots,
  note: pipelineRuleLabel(PipelineColumn.DISCARDED),
  target: PipelineColumn.DISCARDED,
};

function laneOf(column: PipelineColumn): PipelineLane {
  return pipelineLanes.find((lane) => lane.columns.includes(column)) ?? discardedLane;
}

export function usePipelineMoves(
  items: readonly OpportunityListItem[],
  onMoved: () => void,
): PipelineMoves {
  const [placedColumns, setPlacedColumns] = useState<ReadonlyMap<string, PipelineColumn>>(
    new Map(),
  );
  const [pending, setPending] = useState<PendingMove | null>(null);
  const [chooserId, setChooserId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [arrivedId, setArrivedId] = useState<string | null>(null);
  const [problems, setProblems] = useState<CardProblems | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const columnOf = (item: OpportunityListItem): PipelineColumn =>
    placedColumns.get(item.opportunity.id) ?? item.opportunity.pipelineColumn;
  const place = (opportunityId: string, column: PipelineColumn | null): void => {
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
    to: PipelineColumn,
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
      const column = view.opportunity.pipelineColumn;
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
  const request = (item: OpportunityListItem, to: PipelineColumn): void => {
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

export type PipelineLane = {
  readonly columns: readonly PipelineColumn[];
  readonly label: string;
  readonly note: string;
  readonly target: PipelineColumn;
};

export type PipelineMoves = {
  readonly announcement: () => string;
  readonly arrivedId: () => string | null;
  readonly busyId: () => string | null;
  readonly chooserId: () => string | null;
  readonly closeChooser: () => void;
  readonly closeReason: () => void;
  readonly columnOf: (item: OpportunityListItem) => PipelineColumn;
  readonly drag: CardDrag;
  readonly isDropTarget: (
    column: PipelineColumn,
    laneColumns: readonly PipelineColumn[],
  ) => boolean;
  readonly itemsIn: (column: PipelineColumn) => readonly OpportunityListItem[];
  readonly move: (item: OpportunityListItem, to: PipelineColumn, reason: string) => Promise<void>;
  readonly pending: () => PendingMove | null;
  readonly problemsOf: (opportunityId: string) => readonly string[];
  readonly request: (item: OpportunityListItem, to: PipelineColumn) => void;
  readonly toggleChooser: (opportunityId: string) => void;
};

type CardProblems = { readonly opportunityId: string; readonly problems: readonly string[] };

type PendingMove = { readonly opportunityId: string; readonly to: PipelineColumn };
