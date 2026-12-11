import type { ReactNode } from 'react';
import type { NavigateFunction } from 'react-router';
import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { DialogRouter } from '#source/client/design-system/dialog-route';
import { DialogRouterProvider } from '#source/client/design-system/dialog-route';
import { DIALOG_PARAMETER } from '#source/contract/app-addresses';

export function DialogRouting(props: DialogRoutingProps): ReactNode {
  const location = useLocation();
  const navigate = useNavigate();
  const router = useMemo<DialogRouter>(
    () => ({
      close: (route) => {
        changeDialogs(navigate, (routes) => routes.filter((each) => each !== route));
      },
      open: (route) => {
        changeDialogs(navigate, (routes) => (routes.includes(route) ? routes : [...routes, route]));
      },
      openRoutes: new URLSearchParams(location.search).getAll(DIALOG_PARAMETER),
    }),
    [location.search, navigate],
  );
  return <DialogRouterProvider value={router}>{props.children}</DialogRouterProvider>;
}

export function pageSearch(search: string): string {
  const parameters = new URLSearchParams(search);
  parameters.delete(DIALOG_PARAMETER);
  const text = parameters.toString();
  return text.length === 0 ? '' : `?${text}`;
}

export function dialogSearch(route: string): string {
  return `?${new URLSearchParams([[DIALOG_PARAMETER, route]]).toString()}`;
}

export function openDialogRoutes(search: string): readonly string[] {
  return new URLSearchParams(search).getAll(DIALOG_PARAMETER);
}

export function useCloseEveryDialog(): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    changeDialogs(navigate, () => []);
  }, [navigate]);
}

function changeDialogs(
  navigate: NavigateFunction,
  change: (routes: readonly string[]) => readonly string[],
): void {
  const parameters = new URLSearchParams(window.location.search);
  const routes = parameters.getAll(DIALOG_PARAMETER);
  const next = change(routes);
  if (next.length === routes.length && next.every((route, index) => route === routes[index])) {
    return;
  }
  parameters.delete(DIALOG_PARAMETER);
  for (const route of next) {
    parameters.append(DIALOG_PARAMETER, route);
  }
  const search = parameters.toString();
  void navigate(
    {
      hash: window.location.hash,
      pathname: window.location.pathname,
      search: search.length === 0 ? '' : `?${search}`,
    },
    { replace: true },
  );
}

type DialogRoutingProps = {
  children: ReactNode;
};
