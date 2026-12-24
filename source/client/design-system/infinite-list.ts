import { startTransition, useEffect, useState } from 'react';

const RETRY_DELAY_IN_MILLISECONDS = 2000;

export function useInfiniteList<T>(source: InfiniteSource<T>): InfiniteList<T> {
  const [loaded, setLoaded] = useState(() => firstPage(source));
  const [isLoading, setIsLoading] = useState(false);
  const failure = useFailureRetry();
  if (loaded.firstItems !== source.firstItems) {
    setLoaded(firstPage(source));
  }
  const loadMore = async (): Promise<void> => {
    const pageNumber = loaded.pageNumber + 1;
    setIsLoading(true);
    try {
      const next = await source.load(pageNumber);
      startTransition(() => {
        setLoaded((current) =>
          current.firstItems === source.firstItems
            ? { ...current, items: [...current.items, ...next], pageNumber }
            : current,
        );
        setIsLoading(false);
      });
    } catch {
      failure.fail();
      setIsLoading(false);
    }
  };
  return {
    handleReached: loadMore,
    hasMore: loaded.pageNumber < source.pageCount,
    isLoading,
    isWatching: !failure.hasFailed && !isLoading,
    items: loaded.items,
  };
}

function firstPage<T>(source: InfiniteSource<T>): LoadedPages<T> {
  return {
    firstItems: source.firstItems,
    items: source.firstItems,
    pageNumber: source.firstPageNumber,
  };
}

export function useFailureRetry(): FailureRetry {
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => {
    if (!hasFailed) {
      return stopNothing;
    }
    const timer = window.setTimeout(() => {
      setHasFailed(false);
    }, RETRY_DELAY_IN_MILLISECONDS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [hasFailed]);
  return {
    fail: () => {
      setHasFailed(true);
    },
    hasFailed,
  };
}

function stopNothing(): null {
  return null;
}

type FailureRetry = { fail: () => void; hasFailed: boolean };

export type InfiniteList<T> = {
  handleReached: () => Promise<void>;
  hasMore: boolean;
  isLoading: boolean;
  isWatching: boolean;
  items: readonly T[];
};

export type InfiniteSource<T> = {
  firstItems: readonly T[];
  firstPageNumber: number;
  load: (pageNumber: number) => Promise<readonly T[]>;
  pageCount: number;
};

type LoadedPages<T> = { firstItems: readonly T[]; items: readonly T[]; pageNumber: number };
