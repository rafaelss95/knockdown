import { useCallback, useEffect, useRef } from 'react';

export function useLatestCallback<Inputs extends readonly unknown[], Answer>(
  callback: (...inputs: Inputs) => Answer,
): (...inputs: Inputs) => Answer {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  return useCallback((...inputs: Inputs) => latest.current(...inputs), []);
}
