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
    const awaitedPlace = isSamePage
      ? placeOnSamePage(arrival, key, awaited.current)
      : placeOnOtherPage(arrival, key);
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
    handleScroll: (): void => {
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

function placeOnOtherPage(arrival: Arrival, key: string): number | null {
  switch (arrival) {
    case Arrival.JUMP:
      return placeByVisit.get(key) ?? null;
    case Arrival.REPLACEMENT:
      return null;
    case Arrival.RETURN:
      return placeByVisit.get(key) ?? null;
    case Arrival.STEP:
      return null;
  }
}

function placeOnSamePage(
  arrival: Arrival,
  key: string,
  awaited: AwaitedPlace | null,
): number | null {
  switch (arrival) {
    case Arrival.JUMP:
      return null;
    case Arrival.REPLACEMENT:
      return awaited == null || isReached(awaited) ? null : awaited.place;
    case Arrival.RETURN:
      return placeByVisit.get(key) ?? null;
    case Arrival.STEP:
      return null;
  }
}

function isReached({ place, shownPlace }: AwaitedPlace): boolean {
  return place - shownPlace <= TOLERANCE_IN_PIXELS;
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

function hasLeft(element: Element, { shownPlace }: AwaitedPlace): boolean {
  const lastPlace = element.scrollHeight - element.clientHeight;
  return Math.abs(element.scrollTop - Math.min(shownPlace, lastPlace)) > TOLERANCE_IN_PIXELS;
}

export type Visit = { arrival: Arrival; key: string; page: string };

type AwaitedPlace = { place: number; shownPlace: number };

type VisitPlace = { handleScroll: () => void; scroller: RefObject<HTMLDivElement | null> };
