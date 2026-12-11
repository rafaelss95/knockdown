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
        }
      },
      (error: unknown) => {
        if (isCurrent) {
          setLoaded({ error, key: request.key, view: null });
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
    lastView: loaded.view,
    reload,
    show,
    view: isCurrentKey ? loaded.view : null,
  };
}

type LoadedState<T> = {
  error: unknown;
  key: string | null;
  view: T | null;
};

export type LoadedView<T> = {
  error: unknown;
  lastView: T | null;
  reload: () => void;
  show: (view: T) => void;
  view: T | null;
};
