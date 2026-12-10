const VIEW_STORAGE_PREFIX = 'view:';
const PHONE_QUERY = '(max-width: 45rem)';

export enum ListView {
  CARDS = 'cards',
  TABLE = 'table',
}

export function storedListView(screen: string): ListView {
  try {
    const stored = window.localStorage.getItem(`${VIEW_STORAGE_PREFIX}${screen}`);
    return stored === ListView.CARDS ? ListView.CARDS : ListView.TABLE;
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

export function isPhoneScreen(): boolean {
  if (typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(PHONE_QUERY).matches;
}
