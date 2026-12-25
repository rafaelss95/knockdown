import type { RefObject } from 'react';
import { useLayoutEffect, useRef } from 'react';
import { noop } from '#source/client/design-system/noop';

const takeoverEvents = ['keydown', 'pointerdown', 'touchstart', 'wheel'] as const;
const placeByVisit = new Map<string, number>();

export function useVisitPlace(visit: Visit): VisitPlace {
  const { isReturning, key, page } = visit;
  const scroller = useRef<HTMLDivElement>(null);
  const shownPage = useRef<string | null>(null);
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element == null) {
      return noop;
    }
    if (shownPage.current === page) {
      placeByVisit.set(key, element.scrollTop);
      return noop;
    }
    shownPage.current = page;
    const place = isReturning ? (placeByVisit.get(key) ?? 0) : 0;
    const restore = (): void => {
      element.scrollTop = place;
    };
    restore();
    return place === 0 ? noop : keepPlace(element.firstElementChild, restore);
  }, [isReturning, key, page]);
  return {
    handleScroll: () => {
      placeByVisit.set(key, scroller.current?.scrollTop ?? 0);
    },
    scroller,
  };
}

function keepPlace(content: Element | null, restore: () => void): () => void {
  if (content == null || typeof ResizeObserver !== 'function') {
    return noop;
  }
  const observer = new ResizeObserver(restore);
  const takeover = new AbortController();
  const stop = (): void => {
    observer.unobserve(content);
    takeover.abort();
  };
  for (const name of takeoverEvents) {
    window.addEventListener(name, stop, { passive: true, signal: takeover.signal });
  }
  observer.observe(content);
  return stop;
}

export type Visit = { isReturning: boolean; key: string; page: string };

type VisitPlace = { handleScroll: () => void; scroller: RefObject<HTMLDivElement | null> };
