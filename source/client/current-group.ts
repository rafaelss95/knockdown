import { createContext, useContext, useEffect, useState } from 'react';
import { doNothing } from '#source/client/design-system/do-nothing';

const CurrentGroupContext = createContext<CurrentGroup>({ groupId: null, show: doNothing });
export const CurrentGroupProvider = CurrentGroupContext.Provider;

export function useCurrentGroupState(): CurrentGroup {
  const [groupId, setGroupId] = useState<string | null>(null);
  return { groupId, show: setGroupId };
}

export function useCurrentGroup(groupId: string | null): void {
  const { show } = useContext(CurrentGroupContext);
  useEffect(() => {
    show(groupId);
    return () => {
      show(null);
    };
  }, [groupId, show]);
}

export function useCurrentGroupId(): string | null {
  return useContext(CurrentGroupContext).groupId;
}

export type CurrentGroup = { groupId: string | null; show: (groupId: string | null) => void };
