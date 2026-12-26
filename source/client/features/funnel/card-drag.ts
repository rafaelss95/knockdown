import { useEffect, useMemo } from 'react';
import type { FunnelColumn } from '#source/domain/funnel';
import { useLatestCallback } from '#source/client/design-system/latest-callback';
import { enumValue } from '#source/client/enums';
import { Store } from '#source/client/store';
import { funnelColumns } from '#source/domain/funnel';

const DRAG_THRESHOLD_IN_PIXELS = 6;
const restingDrag: DragView = { draggedId: null, offset: { left: 0, top: 0 }, target: null };
const restingPointer: PointerState = {
  column: null,
  hasJustDragged: false,
  isDragging: false,
  start: null,
};

export function useCardDrag(onDrop: CardDrop): CardDrag {
  const drop = useLatestCallback(onDrop);
  const active = useMemo(() => cardDrag(drop), [drop]);
  useEffect(
    () => (): void => {
      active.unlisten();
    },
    [active],
  );
  return active;
}

function cardDrag(drop: CardDrop): ActiveDrag {
  const view = new Store(restingDrag);
  const pointer = new Store(restingPointer);
  const listeners = dragListeners(pointer, drop, view);
  return {
    cancel: listeners.stop,
    consumeDrag: (): boolean => {
      const state = pointer.current();
      pointer.change({ ...state, hasJustDragged: false });
      return state.hasJustDragged;
    },
    press: (opportunityId, event): void => {
      if (event.button !== 0 || pointer.current().start != null) {
        return;
      }
      const start = { left: event.clientX, opportunityId, top: event.clientY };
      pointer.change({ ...restingPointer, start });
      addEventListener('pointermove', listeners.follow);
      addEventListener('pointerup', listeners.release);
      addEventListener('pointercancel', listeners.stop);
    },
    unlisten: listeners.unlisten,
    view,
  };
}

function dragListeners(
  pointer: Store<PointerState>,
  drop: CardDrop,
  view: Store<DragView>,
): DragListeners {
  const listeners: DragListeners = {
    follow: (event): void => {
      followPointer(pointer, event, view);
    },
    release: (): void => {
      const { column, isDragging, start } = pointer.current();
      listeners.stop();
      pointer.change({ ...restingPointer, hasJustDragged: isDragging });
      if (isDragging && start != null && column != null) {
        drop(start.opportunityId, column);
      }
    },
    stop: (): void => {
      listeners.unlisten();
      view.change(restingDrag);
    },
    unlisten: (): void => {
      const { hasJustDragged } = pointer.current();
      pointer.change({ ...restingPointer, hasJustDragged });
      removeEventListener('pointermove', listeners.follow);
      removeEventListener('pointerup', listeners.release);
      removeEventListener('pointercancel', listeners.stop);
    },
  };
  return listeners;
}

function followPointer(
  pointer: Store<PointerState>,
  event: PointerLike,
  view: Store<DragView>,
): void {
  const state = pointer.current();
  if (state.start == null) {
    return;
  }
  const { left, opportunityId, top } = state.start;
  const offset = { left: event.clientX - left, top: event.clientY - top };
  const distance = Math.hypot(offset.left, offset.top);
  if (!state.isDragging && distance < DRAG_THRESHOLD_IN_PIXELS) {
    return;
  }
  const column = columnAt(event.clientX, event.clientY, opportunityId);
  pointer.change({ ...state, column, isDragging: true });
  view.change({ draggedId: opportunityId, offset, target: column });
}

function columnAt(left: number, top: number, opportunityId: string): FunnelColumn | null {
  for (const element of document.elementsFromPoint(left, top)) {
    if (element.closest(`[data-card="${opportunityId}"]`) != null) {
      continue;
    }
    const column = element.closest<HTMLElement>('[data-column]')?.dataset.column ?? '';
    return enumValue(funnelColumns, column);
  }
  return null;
}

type ActiveDrag = {
  cancel: () => void;
  consumeDrag: () => boolean;
  press: (opportunityId: string, event: PointerLike) => void;
  unlisten: () => void;
  view: Store<DragView>;
};

export type CardDrag = {
  cancel: () => void;
  consumeDrag: () => boolean;
  press: (opportunityId: string, event: PointerLike) => void;
  view: Store<DragView>;
};

type CardDrop = (opportunityId: string, column: FunnelColumn) => void;

type DragListeners = {
  follow: (event: PointerEvent) => void;
  release: () => void;
  stop: () => void;
  unlisten: () => void;
};

type DragOffset = { left: number; top: number };

export type DragView = {
  draggedId: string | null;
  offset: DragOffset;
  target: FunnelColumn | null;
};

type PointerLike = { button: number; clientX: number; clientY: number };

type PointerStart = { left: number; opportunityId: string; top: number };

type PointerState = {
  column: FunnelColumn | null;
  hasJustDragged: boolean;
  isDragging: boolean;
  start: PointerStart | null;
};
