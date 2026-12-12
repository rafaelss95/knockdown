import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePendingWork } from '#source/client/dialog-routing';

const RELOAD_EVENT = 'reload';
const reloads = new EventTarget();

export function reloadEveryView(): void {
  reloads.dispatchEvent(new Event(RELOAD_EVENT));
}

export function useLoadedView<T>(load: () => Promise<T>, key: string): LoadedView<T> {
  const [loaded, setLoaded] = useState<LoadedState<T>>({ error: null, key: null, view: null });
  const [round, setRound] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const latestLoad = useRef(load);
  useEffect(() => {
    latestLoad.current = load;
  });
  const request = useMemo(() => ({ key, round }), [key, round]);
  useEffect(() => {
    let isCurrent = true;
    latestLoad.current().then(
      (view) => {
        if (isCurrent) {
          setLoaded({ error: null, key: request.key, view });
          setIsRefreshing(false);
        }
      },
      (error: unknown) => {
        if (isCurrent) {
          setLoaded({ error, key: request.key, view: null });
          setIsRefreshing(false);
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [request]);
  const show = useCallback(
    (view: T): void => {
      setLoaded({ error: null, key, view });
    },
    [key],
  );
  const reload = useCallback((): void => {
    setRound((current) => current + 1);
  }, []);
  const refresh = useCallback((): void => {
    setIsRefreshing(true);
    setRound((current) => current + 1);
  }, []);
  useEffect(() => {
    reloads.addEventListener(RELOAD_EVENT, reload);
    return () => {
      reloads.removeEventListener(RELOAD_EVENT, reload);
    };
  }, [reload]);
  const isCurrentKey = loaded.key === key;
  usePendingWork(!isCurrentKey);
  return {
    error: isCurrentKey ? loaded.error : null,
    isRefreshing,
    lastView: loaded.view,
    refresh,
    reload,
    show,
    view: isCurrentKey ? loaded.view : null,
  };
}

type LoadedState<T> = {
  readonly error: unknown;
  readonly key: string | null;
  readonly view: T | null;
};

export type LoadedView<T> = {
  readonly error: unknown;
  readonly isRefreshing: boolean;
  readonly lastView: T | null;
  readonly refresh: () => void;
  readonly reload: () => void;
  readonly show: (view: T) => void;
  readonly view: T | null;
};
