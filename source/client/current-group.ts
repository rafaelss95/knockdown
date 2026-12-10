import { createContext, createEffect, createSignal, useContext } from 'solid-js';

export const CurrentGroupContext = createContext<CurrentGroup>();

export function createCurrentGroup(): CurrentGroup {
  const [groupId, setGroupId] = createSignal<string | null>(null);
  return { groupId, show: setGroupId };
}

export function useCurrentGroup(groupId: () => string): void {
  const current = useContext(CurrentGroupContext);
  createEffect(groupId, (id) => {
    current.show(id);
    return () => {
      current.show(null);
    };
  });
}

export function currentGroupId(): () => string | null {
  return useContext(CurrentGroupContext).groupId;
}

export type CurrentGroup = {
  groupId: () => string | null;
  show: (groupId: string | null) => void;
};
