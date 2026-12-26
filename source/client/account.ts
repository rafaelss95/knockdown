import { createContext, useContext } from 'react';
import type { LoadedView } from '#source/client/loaded-view';
import type { GroupsView } from '#source/contract/api';
import { loadGroups } from '#source/client/api/groups';
import { noop } from '#source/client/design-system/noop';
import { useLoadedView } from '#source/client/loaded-view';

const SPACE_PATTERN = /\s+/u;
const INITIAL_COUNT = 2;
const ACCOUNT_KEY = 'account';
const AccountContext = createContext<LoadedView<GroupsView>>({
  error: null,
  isRefreshing: false,
  lastView: null,
  refresh: noop,
  reload: noop,
  show: noop,
  view: null,
});
export const AccountProvider = AccountContext.Provider;

export function useAccountState(): LoadedView<GroupsView> {
  return useLoadedView(loadGroups, ACCOUNT_KEY);
}

export function useAccount(): LoadedView<GroupsView> {
  return useContext(AccountContext);
}

export function initialsOf(displayName: string): string {
  const words = displayName
    .trim()
    .split(SPACE_PATTERN)
    .filter((word) => word.length > 0);
  const first = words[0] ?? '';
  const last = words.length > 1 ? (words.at(-1) ?? '') : '';
  const letters = last.length === 0 ? first.slice(0, INITIAL_COUNT) : `${first[0]}${last[0]}`;
  return letters.toUpperCase();
}
