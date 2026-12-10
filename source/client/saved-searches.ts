import { Store, useStore } from '#source/client/store.ts';

const STORAGE_PREFIX = 'searches:';
const changes = new Store(0);

export function useSavedSearches(key: string): readonly SavedListSearch[] {
  useStore(changes);
  return storedSearches(key);
}

export function saveListSearch(key: string, search: SavedListSearch): boolean {
  const others = storedSearches(key).filter((saved) => saved.name !== search.name);
  return writeSearches(key, [search, ...others]);
}

export function removeListSearch(key: string, name: string): boolean {
  return writeSearches(
    key,
    storedSearches(key).filter((saved) => saved.name !== name),
  );
}

function storedSearches(key: string): readonly SavedListSearch[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_PREFIX + key) ?? '[]');
    if (!Array.isArray(parsed)) {
      return [];
    }
    const searches: SavedListSearch[] = [];
    for (const item of parsed) {
      const name = textOf(item, 'name');
      const query = textOf(item, 'query');
      if (name.length > 0) {
        searches.push({ name, query });
      }
    }
    return searches;
  } catch {
    return [];
  }
}

function writeSearches(key: string, searches: readonly SavedListSearch[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(searches));
    changes.change(changes.current() + 1);
    return true;
  } catch {
    return false;
  }
}

function textOf(item: unknown, field: string): string {
  if (typeof item !== 'object' || item === null || !(field in item)) {
    return '';
  }
  const value: unknown = Reflect.get(item, field);
  return typeof value === 'string' ? value : '';
}

export type SavedListSearch = {
  name: string;
  query: string;
};
