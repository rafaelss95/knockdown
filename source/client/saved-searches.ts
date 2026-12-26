import { useEffect, useState } from 'react';
import type { ListSearchRequest, ListSearchView } from '#source/contract/api';
import { loadListSearches, removeListSearch, saveListSearch } from '#source/client/api/groups';

export function useListSearches(groupId: string): ListSearches {
  const [loaded, setLoaded] = useState<LoadedSearches>({ groupId: '', searches: [] });
  useEffect(() => {
    let isCurrent = true;
    const load = async (): Promise<void> => {
      const searches = await listSearchesOf(groupId);
      if (isCurrent) {
        setLoaded((current) => (current.groupId === groupId ? current : { groupId, searches }));
      }
    };
    load().catch(reportError);
    return (): void => {
      isCurrent = false;
    };
  }, [groupId]);
  return {
    remove: async (searchId): Promise<boolean> => {
      try {
        const view = await removeListSearch(groupId, searchId);
        setLoaded({ groupId, searches: view.searches });
        return true;
      } catch {
        return false;
      }
    },
    save: async (search): Promise<boolean> => {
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

async function listSearchesOf(groupId: string): Promise<ReadonlyArray<ListSearchView>> {
  try {
    const view = await loadListSearches(groupId);
    return view.searches;
  } catch {
    return [];
  }
}

export type ListSearches = {
  remove: (searchId: string) => Promise<boolean>;
  save: (search: ListSearchRequest) => Promise<boolean>;
  searches: ReadonlyArray<ListSearchView>;
};

type LoadedSearches = { groupId: string; searches: ReadonlyArray<ListSearchView> };
