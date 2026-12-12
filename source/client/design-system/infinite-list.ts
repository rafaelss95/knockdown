import { useCallback, useEffect, useRef, useState } from 'react';

export function useInfiniteList<T>(source: InfiniteSource<T>): InfiniteList<T> {
  const [base, setBase] = useState(source.firstItems);
  const [items, setItems] = useState<readonly T[]>(source.firstItems);
  const [pageNumber, setPageNumber] = useState(source.firstPageNumber);
  const [isLoading, setIsLoading] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const latest = useRef(source);
  useEffect(() => {
    latest.current = source;
  });
  if (base !== source.firstItems) {
    setBase(source.firstItems);
    setItems(source.firstItems);
    setPageNumber(source.firstPageNumber);
  }
  const hasMore = pageNumber < source.pageCount;
  const loadMore = useCallback(async (): Promise<void> => {
    const current = latest.current;
    setIsLoading(true);
    try {
      const next = await current.load(pageNumber + 1);
      setItems((shown) => [...shown, ...next]);
      setPageNumber(pageNumber + 1);
    } catch {
      setHasFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [pageNumber]);
  const sentinel = useSentinel(hasMore && !hasFailed && !isLoading, () => {
    void loadMore();
  });
  return { hasFailed, hasMore, isLoading, items, retry: () => setHasFailed(false), sentinel };
}

export function useSentinel(
  isWatching: boolean,
  onReached: () => void,
): (element: HTMLElement | null) => void {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const latest = useRef(onReached);
  useEffect(() => {
    latest.current = onReached;
  });
  useEffect(() => {
    if (element == null || !isWatching || typeof IntersectionObserver !== 'function') {
      return stopNothing;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.unobserve(element);
        latest.current();
      }
    });
    observer.observe(element);
    return () => {
      observer.unobserve(element);
    };
  }, [element, isWatching]);
  return setElement;
}

function stopNothing(): null {
  return null;
}

export type InfiniteList<T> = {
  hasFailed: boolean;
  hasMore: boolean;
  isLoading: boolean;
  items: readonly T[];
  retry: () => void;
  sentinel: (element: HTMLElement | null) => void;
};

export type InfiniteSource<T> = {
  firstItems: readonly T[];
  firstPageNumber: number;
  load: (pageNumber: number) => Promise<readonly T[]>;
  pageCount: number;
};
