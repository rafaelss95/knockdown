import { createContext, useContext, useEffect, useState } from 'react';
import { noop } from '#source/client/design-system/noop';

const CurrentGroupContext = createContext<string | null>(null);
const ShowGroupContext = createContext<ShowGroup>(noop);
export const CurrentGroupProvider = CurrentGroupContext.Provider;
export const ShowGroupProvider = ShowGroupContext.Provider;

export function useCurrentGroupState(): CurrentGroup {
  const [groupId, setGroupId] = useState<string | null>(null);
  return { groupId, show: setGroupId };
}

export function useCurrentGroup(groupId: string | null): void {
  const show = useContext(ShowGroupContext);
  useEffect(() => {
    show(groupId);
    return (): void => {
      show(null);
    };
  }, [groupId, show]);
}

export function useCurrentGroupId(): string | null {
  return useContext(CurrentGroupContext);
}

type CurrentGroup = { groupId: string | null; show: ShowGroup };

type ShowGroup = (groupId: string | null) => void;
