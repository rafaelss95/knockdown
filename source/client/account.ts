import type { SourceAccessor } from 'solid-js';
import { createContext, createMemo, useContext } from 'solid-js';
import type { GroupsView } from '#source/contract/api.ts';
import { loadGroups } from '#source/client/api/groups.ts';

const INITIAL_COUNT = 2;
export const AccountContext = createContext<Account>();

export function createAccount(): Account {
  const view = createMemo(async () => loadGroups());
  return { view };
}

export function useAccount(): Account {
  return useContext(AccountContext);
}

export function initialsOf(displayName: string): string {
  const words = displayName
    .trim()
    .split(/\s+/u)
    .filter((word) => word.length > 0);
  const first = words[0] ?? '';
  const last = words.length > 1 ? (words.at(-1) ?? '') : '';
  const letters = last.length === 0 ? first.slice(0, INITIAL_COUNT) : `${first[0]}${last[0]}`;
  return letters.toUpperCase();
}

export type Account = {
  view: SourceAccessor<GroupsView>;
};
