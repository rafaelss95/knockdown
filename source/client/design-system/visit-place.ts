import type { RefObject } from 'react';
import { useLayoutEffect, useRef } from 'react';
import { noop } from '#source/client/design-system/noop';

const TOLERANCE_IN_PIXELS = 1;
const placeByVisit = new Map<string, number>();

export enum Arrival {
  JUMP = 'jump',
  REPLACEMENT = 'replacement',
  RETURN = 'return',
  STEP = 'step',
}

export function useVisitPlace(visit: Visit): VisitPlace {
  const { arrival, key, page } = visit;
  const scroller = useRef<HTMLDivElement>(null);
  const shownPage = useRef<string | null>(null);
  const awaited = useRef<AwaitedPlace | null>(null);
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element == null) {
      return noop;
    }
    const isSamePage = shownPage.current === page;
    const isReturning = arrival === Arrival.RETURN || (arrival === Arrival.JUMP && !isSamePage);
    const keptPlace = isSamePage && arrival === Arrival.REPLACEMENT ? awaited.current?.place : null;
    const awaitedPlace = (isReturning ? placeByVisit.get(key) : keptPlace) ?? null;
    const place = awaitedPlace ?? (isSamePage ? element.scrollTop : 0);
    shownPage.current = page;
    awaited.current = awaitedPlace == null ? null : { place, shownPlace: place };
    placeByVisit.set(key, place);
    const bringBack = (): void => {
      if (awaited.current != null) {
        element.scrollTop = place;
        awaited.current.shownPlace = element.scrollTop;
      }
    };
    element.scrollTop = place;
    bringBack();
    return awaitedPlace == null ? noop : watchSize(element.firstElementChild, bringBack);
  }, [arrival, key, page]);
  return {
    handleScroll: () => {
      const element = scroller.current;
      if (element == null) {
        return;
      }
      if (awaited.current != null && hasLeft(element, awaited.current)) {
        awaited.current = null;
      }
      placeByVisit.set(key, awaited.current?.place ?? element.scrollTop);
    },
    scroller,
  };
}

function watchSize(content: Element | null, onChange: () => void): () => void {
  if (content == null || typeof ResizeObserver !== 'function') {
    return noop;
  }
  const observer = new ResizeObserver(onChange);
  observer.observe(content);
  return () => {
    observer.unobserve(content);
  };
}

function hasLeft(element: Element, { place, shownPlace }: AwaitedPlace): boolean {
  const { clientHeight, scrollHeight, scrollTop } = element;
  const lastPlace = scrollHeight - clientHeight;
  const isHeldByShortContent =
    scrollTop >= lastPlace - TOLERANCE_IN_PIXELS && scrollTop <= place + TOLERANCE_IN_PIXELS;
  return Math.abs(scrollTop - shownPlace) > TOLERANCE_IN_PIXELS && !isHeldByShortContent;
}

export type Visit = { arrival: Arrival; key: string; page: string };

type AwaitedPlace = { place: number; shownPlace: number };

type VisitPlace = { handleScroll: () => void; scroller: RefObject<HTMLDivElement | null> };
