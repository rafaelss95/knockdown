import { createSignal, onCleanup } from "solid-js";
import type { BoardColumn } from "#source/domain/board.ts";
import { enumValue } from "#source/client/enums.ts";
import { boardColumns } from "#source/domain/board.ts";

const DRAG_THRESHOLD_IN_PIXELS = 6;

export function createCardDrag(
  onDrop: (opportunityId: string, column: BoardColumn) => void,
): CardDrag {
  const [draggedId, setDraggedId] = createSignal<string | null>(null);
  const [target, setTarget] = createSignal<BoardColumn | null>(null);
  let start: PointerStart | null = null;
  let isDragging = false;
  let hasJustDragged = false;
  let column: BoardColumn | null = null;
  const listeners = {
    follow: (event: PointerEvent): void => {
      if (start == null) {
        return;
      }
      const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (!isDragging && distance < DRAG_THRESHOLD_IN_PIXELS) {
        return;
      }
      isDragging = true;
      column = columnAt(event.clientX, event.clientY, start.opportunityId);
      setDraggedId(start.opportunityId);
      setTarget(column);
    },
    release: (): void => {
      const opportunityId = start?.opportunityId ?? null;
      const dropped = column;
      const wasDragging = isDragging;
      listeners.stop();
      hasJustDragged = wasDragging;
      if (wasDragging && opportunityId != null && dropped != null) {
        onDrop(opportunityId, dropped);
      }
    },
    stop: (): void => {
      listeners.unlisten();
      setDraggedId(null);
      setTarget(null);
    },
    unlisten: (): void => {
      start = null;
      isDragging = false;
      column = null;
      window.removeEventListener("pointermove", listeners.follow);
      window.removeEventListener("pointerup", listeners.release);
      window.removeEventListener("pointercancel", listeners.stop);
    },
  };
  const press = (opportunityId: string, event: PointerEvent): void => {
    if (event.button !== 0 || start != null) {
      return;
    }
    start = { opportunityId, x: event.clientX, y: event.clientY };
    hasJustDragged = false;
    window.addEventListener("pointermove", listeners.follow);
    window.addEventListener("pointerup", listeners.release);
    window.addEventListener("pointercancel", listeners.stop);
  };
  const consumeDrag = (): boolean => {
    const wasDragged = hasJustDragged;
    hasJustDragged = false;
    return wasDragged;
  };
  onCleanup(listeners.unlisten);
  return { consumeDrag, draggedId, press, target };
}

function columnAt(x: number, y: number, opportunityId: string): BoardColumn | null {
  for (const element of document.elementsFromPoint(x, y)) {
    if (element.closest(`[data-card="${opportunityId}"]`) != null) {
      continue;
    }
    const column = element.closest("[data-column]")?.getAttribute("data-column") ?? "";
    return enumValue(boardColumns(), column);
  }
  return null;
}

export type CardDrag = {
  consumeDrag: () => boolean;
  draggedId: () => string | null;
  press: (opportunityId: string, event: PointerEvent) => void;
  target: () => BoardColumn | null;
};

type PointerStart = {
  opportunityId: string;
  x: number;
  y: number;
};
