import { useSyncExternalStore } from 'react';

const VIEW_STORAGE_PREFIX = 'view:';
const PHONE_QUERY = '(max-width: 45rem)';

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
  try {
    window.localStorage.setItem(`${VIEW_STORAGE_PREFIX}${screen}`, view);
    return true;
  } catch {
    return false;
  }
}

export function usePhoneScreen(): boolean {
  return useSyncExternalStore(listenToPhoneScreen, isPhoneScreen);
}

function isPhoneScreen(): boolean {
  if (typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(PHONE_QUERY).matches;
}

function listenToPhoneScreen(listener: () => void): () => void {
  if (typeof window.matchMedia !== 'function') {
    return stopNothing;
  }
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener('change', listener);
  return () => {
    query.removeEventListener('change', listener);
  };
}

function stopNothing(): null {
  return null;
}
