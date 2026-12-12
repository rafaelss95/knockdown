import { createContext, useContext, useEffect, useState } from 'react';

const CurrentGroupContext = createContext<CurrentGroup>({ groupId: null, show: () => null });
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

export type CurrentGroup = {
  readonly groupId: string | null;
  readonly show: (groupId: string | null) => void;
};
