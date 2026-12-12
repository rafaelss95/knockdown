import { useEffect, useMemo, useRef, useState } from 'react';
import type { PipelineColumn } from '#source/domain/pipeline';
import { enumValue } from '#source/client/enums';
import { pipelineColumns } from '#source/domain/pipeline';

const DRAG_THRESHOLD_IN_PIXELS = 6;
const restingOffset: DragOffset = { x: 0, y: 0 };

export function useCardDrag(
  onDrop: (opportunityId: string, column: PipelineColumn) => void,
): CardDrag {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [target, setTarget] = useState<PipelineColumn | null>(null);
  const [offset, setOffset] = useState<DragOffset>(restingOffset);
  const drag = useRef<DragState>({
    column: null,
    hasJustDragged: false,
    isDragging: false,
    start: null,
  });
  const latestDrop = useRef(onDrop);
  useEffect(() => {
    latestDrop.current = onDrop;
  });
  const active = useMemo(() => {
    const created: DragListeners = {
      follow: (event: PointerEvent): void => {
        const state = drag.current;
        if (state.start == null) {
          return;
        }
        const distance = Math.hypot(event.clientX - state.start.x, event.clientY - state.start.y);
        if (!state.isDragging && distance < DRAG_THRESHOLD_IN_PIXELS) {
          return;
        }
        state.isDragging = true;
        setOffset({ x: event.clientX - state.start.x, y: event.clientY - state.start.y });
        state.column = columnAt(event.clientX, event.clientY, state.start.opportunityId);
        setDraggedId(state.start.opportunityId);
        setTarget(state.column);
      },
      release: (): void => {
        const state = drag.current;
        const opportunityId = state.start?.opportunityId ?? null;
        const dropped = state.column;
        const wasDragging = state.isDragging;
        created.stop();
        state.hasJustDragged = wasDragging;
        if (wasDragging && opportunityId != null && dropped != null) {
          latestDrop.current(opportunityId, dropped);
        }
      },
      stop: (): void => {
        created.unlisten();
        setDraggedId(null);
        setTarget(null);
      },
      unlisten: (): void => {
        const state = drag.current;
        state.start = null;
        state.isDragging = false;
        state.column = null;
        window.removeEventListener('pointermove', created.follow);
        window.removeEventListener('pointerup', created.release);
        window.removeEventListener('pointercancel', created.stop);
      },
    };
    return created;
  }, []);
  useEffect(
    () => () => {
      active.unlisten();
    },
    [active],
  );
  const press = (opportunityId: string, event: PointerLike): void => {
    const state = drag.current;
    if (event.button !== 0 || state.start != null) {
      return;
    }
    state.start = { opportunityId, x: event.clientX, y: event.clientY };
    state.hasJustDragged = false;
    setOffset(restingOffset);
    window.addEventListener('pointermove', active.follow);
    window.addEventListener('pointerup', active.release);
    window.addEventListener('pointercancel', active.stop);
  };
  const consumeDrag = (): boolean => {
    const wasDragged = drag.current.hasJustDragged;
    drag.current.hasJustDragged = false;
    return wasDragged;
  };
  return {
    consumeDrag,
    draggedId: () => draggedId,
    offset: () => offset,
    press,
    target: () => target,
  };
}

function columnAt(x: number, y: number, opportunityId: string): PipelineColumn | null {
  for (const element of document.elementsFromPoint(x, y)) {
    if (element.closest(`[data-card="${opportunityId}"]`) != null) {
      continue;
    }
    const column = element.closest('[data-column]')?.getAttribute('data-column') ?? '';
    return enumValue(pipelineColumns, column);
  }
  return null;
}

export type CardDrag = {
  readonly consumeDrag: () => boolean;
  readonly draggedId: () => string | null;
  readonly offset: () => DragOffset;
  readonly press: (opportunityId: string, event: PointerLike) => void;
  readonly target: () => PipelineColumn | null;
};

type DragOffset = { readonly x: number; readonly y: number };

type PointerStart = { readonly opportunityId: string; readonly x: number; readonly y: number };

type DragListeners = {
  readonly follow: (event: PointerEvent) => void;
  readonly release: () => void;
  readonly stop: () => void;
  readonly unlisten: () => void;
};

type DragState = {
  column: PipelineColumn | null;
  hasJustDragged: boolean;
  isDragging: boolean;
  start: PointerStart | null;
};

type PointerLike = { readonly button: number; readonly clientX: number; readonly clientY: number };
