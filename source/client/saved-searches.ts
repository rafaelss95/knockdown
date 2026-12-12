import { useEffect, useState } from 'react';
import type { ListSearchRequest, ListSearchView } from '#source/contract/api';
import { loadListSearches, removeListSearch, saveListSearch } from '#source/client/api/groups';

export function useListSearches(groupId: string): ListSearches {
  const [loaded, setLoaded] = useState<LoadedSearches>({ groupId: '', searches: [] });
  useEffect(() => {
    let isCurrent = true;
    loadListSearches(groupId).then(
      (view) => {
        if (isCurrent) {
          setLoaded({ groupId, searches: view.searches });
        }
      },
      () => {
        if (isCurrent) {
          setLoaded({ groupId, searches: [] });
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [groupId]);
  return {
    remove: async (searchId) => {
      try {
        const view = await removeListSearch(groupId, searchId);
        setLoaded({ groupId, searches: view.searches });
        return true;
      } catch {
        return false;
      }
    },
    save: async (search) => {
      try {
        const view = await saveListSearch(groupId, search);
        setLoaded({ groupId, searches: view.searches });
        return true;
      } catch {
        return false;
      }
    },
    searches: loaded.groupId === groupId ? loaded.searches : [],
  };
}

export type ListSearches = {
  readonly remove: (searchId: string) => Promise<boolean>;
  readonly save: (search: ListSearchRequest) => Promise<boolean>;
  readonly searches: readonly ListSearchView[];
};

type LoadedSearches = { readonly groupId: string; readonly searches: readonly ListSearchView[] };
