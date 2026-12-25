import type { RefObject } from 'react';
import { useLayoutEffect, useRef } from 'react';
import { noop } from '#source/client/design-system/noop';

const takeoverEvents = ['keydown', 'pointerdown', 'touchstart', 'wheel'] as const;
const placeByVisit = new Map<string, number>();

export function useVisitPlace(visit: Visit): VisitPlace {
  const { isReturning, key, page } = visit;
  const scroller = useRef<HTMLDivElement>(null);
  const shownPage = useRef<string | null>(null);
  const awaitedPlace = useRef<number | null>(null);
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element == null) {
      return noop;
    }
    const usualPlace = shownPage.current === page ? awaitedPlace.current : 0;
    const place = (isReturning ? placeByVisit.get(key) : null) ?? usualPlace;
    shownPage.current = page;
    awaitedPlace.current = place === 0 ? null : place;
    element.scrollTop = place ?? element.scrollTop;
    placeByVisit.set(key, place ?? element.scrollTop);
    return awaitedPlace.current == null
      ? noop
      : keepPlace({
          content: element.firstElementChild,
          onTakeover: () => {
            awaitedPlace.current = null;
          },
          restore: () => {
            element.scrollTop = awaitedPlace.current ?? element.scrollTop;
          },
        });
  }, [isReturning, key, page]);
  return {
    handleScroll: () => {
      placeByVisit.set(key, awaitedPlace.current ?? scroller.current?.scrollTop ?? 0);
    },
    scroller,
  };
}

function keepPlace({ content, onTakeover, restore }: PlaceKeeping): () => void {
  if (content == null || typeof ResizeObserver !== 'function') {
    onTakeover();
    return noop;
  }
  const observer = new ResizeObserver(restore);
  const takeover = new AbortController();
  const stop = (): void => {
    observer.unobserve(content);
    takeover.abort();
  };
  const handleTakeover = (): void => {
    stop();
    onTakeover();
  };
  for (const name of takeoverEvents) {
    window.addEventListener(name, handleTakeover, { passive: true, signal: takeover.signal });
  }
  observer.observe(content);
  return stop;
}

export type Visit = { isReturning: boolean; key: string; page: string };

type PlaceKeeping = { content: Element | null; onTakeover: () => void; restore: () => void };

type VisitPlace = { handleScroll: () => void; scroller: RefObject<HTMLDivElement | null> };
