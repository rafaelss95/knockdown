import { useEffect, useMemo, useRef } from 'react';
import type { FunnelColumn } from '#source/domain/funnel';
import { useLatestCallback } from '#source/client/design-system/latest-callback';
import { enumValue } from '#source/client/enums';
import { Store } from '#source/client/store';
import { funnelColumns } from '#source/domain/funnel';

const DRAG_THRESHOLD_IN_PIXELS = 6;
const restingDrag: DragView = { draggedId: null, offset: { x: 0, y: 0 }, target: null };

export function useCardDrag(
  onDrop: (opportunityId: string, column: FunnelColumn) => void,
): CardDrag {
  const drag = useRef<DragState>({
    column: null,
    hasJustDragged: false,
    isDragging: false,
    start: null,
  });
  const drop = useLatestCallback(onDrop);
  const active = useMemo(() => {
    const view = new Store(restingDrag);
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
        state.column = columnAt(event.clientX, event.clientY, state.start.opportunityId);
        view.change({
          draggedId: state.start.opportunityId,
          offset: { x: event.clientX - state.start.x, y: event.clientY - state.start.y },
          target: state.column,
        });
      },
      release: (): void => {
        const state = drag.current;
        const opportunityId = state.start?.opportunityId ?? null;
        const dropped = state.column;
        const wasDragging = state.isDragging;
        created.stop();
        state.hasJustDragged = wasDragging;
        if (wasDragging && opportunityId != null && dropped != null) {
          drop(opportunityId, dropped);
        }
      },
      stop: (): void => {
        created.unlisten();
        view.change(restingDrag);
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
    const press = (opportunityId: string, event: PointerLike): void => {
      const state = drag.current;
      if (event.button !== 0 || state.start != null) {
        return;
      }
      state.start = { opportunityId, x: event.clientX, y: event.clientY };
      state.hasJustDragged = false;
      window.addEventListener('pointermove', created.follow);
      window.addEventListener('pointerup', created.release);
      window.addEventListener('pointercancel', created.stop);
    };
    const consumeDrag = (): boolean => {
      const wasDragged = drag.current.hasJustDragged;
      drag.current.hasJustDragged = false;
      return wasDragged;
    };
    return { cancel: created.stop, consumeDrag, press, unlisten: created.unlisten, view };
  }, [drop]);
  useEffect(
    () => () => {
      active.unlisten();
    },
    [active],
  );
  return active;
}

function columnAt(x: number, y: number, opportunityId: string): FunnelColumn | null {
  for (const element of document.elementsFromPoint(x, y)) {
    if (element.closest(`[data-card="${opportunityId}"]`) != null) {
      continue;
    }
    const column = element.closest('[data-column]')?.getAttribute('data-column') ?? '';
    return enumValue(funnelColumns, column);
  }
  return null;
}

export type CardDrag = {
  cancel: () => void;
  consumeDrag: () => boolean;
  press: (opportunityId: string, event: PointerLike) => void;
  view: Store<DragView>;
};

export type DragView = {
  draggedId: string | null;
  offset: DragOffset;
  target: FunnelColumn | null;
};

type DragOffset = { x: number; y: number };

type PointerStart = { opportunityId: string; x: number; y: number };

type DragListeners = {
  follow: (event: PointerEvent) => void;
  release: () => void;
  stop: () => void;
  unlisten: () => void;
};

type DragState = {
  column: FunnelColumn | null;
  hasJustDragged: boolean;
  isDragging: boolean;
  start: PointerStart | null;
};

type PointerLike = { button: number; clientX: number; clientY: number };
