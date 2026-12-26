import type { NavigateOptions, To } from 'react-router';
import { useCallback } from 'react';
import { useNavigate as useRouterNavigate } from 'react-router';

export function useNavigate(): Navigate {
  const navigate = useRouterNavigate();
  return useCallback(
    (to, options): void => {
      Promise.resolve(navigate(to, options)).catch(reportError);
    },
    [navigate],
  );
}

export type Navigate = (to: To, options?: NavigateOptions) => void;
