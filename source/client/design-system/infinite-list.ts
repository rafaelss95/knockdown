import { useCallback, useEffect, useRef, useState } from 'react';

const RETRY_DELAY_IN_MILLISECONDS = 2000;

export function useInfiniteList<T>(source: InfiniteSource<T>): InfiniteList<T> {
  const [base, setBase] = useState(source.firstItems);
  const [items, setItems] = useState<readonly T[]>(source.firstItems);
  const [pageNumber, setPageNumber] = useState(source.firstPageNumber);
  const [isLoading, setIsLoading] = useState(false);
  const failure = useFailureRetry();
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
      failure.fail();
    } finally {
      setIsLoading(false);
    }
  }, [failure, pageNumber]);
  const sentinel = useSentinel(hasMore && !failure.hasFailed && !isLoading, () => {
    void loadMore();
  });
  return { hasMore, isLoading, items, sentinel };
}

export function useFailureRetry(): FailureRetry {
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => {
    if (!hasFailed) {
      return stopNothing;
    }
    const timer = window.setTimeout(() => setHasFailed(false), RETRY_DELAY_IN_MILLISECONDS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [hasFailed]);
  return { fail: () => setHasFailed(true), hasFailed };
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

type FailureRetry = { readonly fail: () => void; readonly hasFailed: boolean };

export type InfiniteList<T> = {
  readonly hasMore: boolean;
  readonly isLoading: boolean;
  readonly items: readonly T[];
  readonly sentinel: (element: HTMLElement | null) => void;
};

export type InfiniteSource<T> = {
  readonly firstItems: readonly T[];
  readonly firstPageNumber: number;
  readonly load: (pageNumber: number) => Promise<readonly T[]>;
  readonly pageCount: number;
};
