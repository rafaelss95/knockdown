import { useState, useSyncExternalStore } from 'react';
import { noop } from '#source/client/design-system/noop';
import { saveLocally } from '#source/client/design-system/save-locally';

const VIEW_STORAGE_PREFIX = 'view:';
const SMALL_SCREEN_QUERY = '(max-width: 45rem)';

export enum ListView {
  CARDS = 'cards',
  TABLE = 'table',
}

export function storedListView(screen: string): ListView {
  try {
    const stored = window.localStorage.getItem(`${VIEW_STORAGE_PREFIX}${screen}`);
    return Object.values(ListView).find((view) => view === stored) ?? ListView.TABLE;
  } catch {
    return ListView.TABLE;
  }
}

export function saveListView(screen: string, view: ListView): boolean {
  return saveLocally(`${VIEW_STORAGE_PREFIX}${screen}`, view);
}

export function useListView(screen: string): ChosenListView {
  const [listView, setListView] = useState(() => storedListView(screen));
  const chooseView = (chosen: ListView): void => {
    setListView(chosen);
    saveListView(screen, chosen);
  };
  return { chooseView, listView };
}

export function useSmallScreen(): boolean {
  return useSyncExternalStore(listenToSmallScreen, isSmallScreen);
}

export function isSmallScreen(): boolean {
  return matchesMedia(SMALL_SCREEN_QUERY);
}

export function matchesMedia(query: string): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
}

function listenToSmallScreen(listener: () => void): () => void {
  if (typeof window.matchMedia !== 'function') {
    return noop;
  }
  const query = window.matchMedia(SMALL_SCREEN_QUERY);
  query.addEventListener('change', listener);
  return () => {
    query.removeEventListener('change', listener);
  };
}

type ChosenListView = { chooseView: (view: ListView) => void; listView: ListView };
