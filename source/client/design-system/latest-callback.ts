import { useCallback, useEffect, useRef } from 'react';

export function useLatestCallback<Inputs extends ReadonlyArray<unknown>, Answer>(
  action: (...inputs: Inputs) => Answer,
): (...inputs: Inputs) => Answer {
  const latest = useRef(action);
  useEffect(() => {
    latest.current = action;
  });
  return useCallback((...inputs: Inputs) => latest.current(...inputs), []);
}
