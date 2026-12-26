import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLatestCallback } from '#source/client/design-system/latest-callback';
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
  const latestLoad = useLatestCallback(load);
  const request = useMemo(() => ({ key, round }), [key, round]);
  useEffect(() => {
    let isCurrent = true;
    const loadView = async (): Promise<void> => {
      const state = await settledState(latestLoad, request.key);
      if (isCurrent) {
        setLoaded(state);
        setIsRefreshing(false);
      }
    };
    loadView().catch(reportError);
    return (): void => {
      isCurrent = false;
    };
  }, [latestLoad, request]);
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
  useReloadOfEveryView(reload);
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

async function settledState<T>(load: () => Promise<T>, key: string): Promise<LoadedState<T>> {
  try {
    return { error: null, key, view: await load() };
  } catch (error) {
    return { error, key, view: null };
  }
}

function useReloadOfEveryView(reload: () => void): void {
  useEffect(() => {
    reloads.addEventListener(RELOAD_EVENT, reload);
    return (): void => {
      reloads.removeEventListener(RELOAD_EVENT, reload);
    };
  }, [reload]);
}

type LoadedState<T> = { error: unknown; key: string | null; view: T | null };

export type LoadedView<T> = {
  error: unknown;
  isRefreshing: boolean;
  lastView: T | null;
  refresh: () => void;
  reload: () => void;
  show: (view: T) => void;
  view: T | null;
};
