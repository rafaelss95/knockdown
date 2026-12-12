import type { ReactNode } from 'react';
import type { NavigateFunction } from 'react-router';
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { DialogRouter } from '#source/client/design-system/dialog-route';
import { DialogRouterProvider } from '#source/client/design-system/dialog-route';
import { DIALOG_PARAMETER } from '#source/contract/app-addresses';

const SETTLE_DELAY_IN_MILLISECONDS = 0;
const address = {
  acceptedParameters: new Map<string, number>(),
  listeners: new Set<() => void>(),
  pendingCount: 0,
  routes: new Map<string, number>(),
};

export function DialogRouting(props: DialogRoutingProps): ReactNode {
  const location = useLocation();
  const navigate = useNavigate();
  const pendingCount = useSyncExternalStore(listenToAddress, currentPendingCount);
  const router = useMemo<DialogRouter>(
    () => ({
      close: (route) => {
        changeDialogs(navigate, (routes) => routes.filter((each) => each !== route));
      },
      hold: holdAddress,
      open: (route) => {
        changeDialogs(navigate, (routes) => (routes.includes(route) ? routes : [...routes, route]));
      },
      openRoutes: new URLSearchParams(location.search).getAll(DIALOG_PARAMETER),
      register: registerRoute,
    }),
    [location.search, navigate],
  );
  useEffect(() => {
    if (pendingCount > 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      keepKnownAddress(navigate, location.pathname, location.search);
    }, SETTLE_DELAY_IN_MILLISECONDS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [location.pathname, location.search, navigate, pendingCount]);
  return <DialogRouterProvider value={router}>{props.children}</DialogRouterProvider>;
}

export function useAcceptedParameters(names: readonly string[]): void {
  const key = names.join('\n');
  useEffect(() => {
    const accepted = key.split('\n');
    for (const name of accepted) {
      address.acceptedParameters.set(name, (address.acceptedParameters.get(name) ?? 0) + 1);
    }
    return () => {
      for (const name of accepted) {
        countDown(address.acceptedParameters, name);
      }
    };
  }, [key]);
}

export function usePendingWork(isPending: boolean): void {
  useEffect(() => {
    if (!isPending) {
      return;
    }
    address.pendingCount += 1;
    announce();
    return () => {
      address.pendingCount -= 1;
      announce();
    };
  }, [isPending]);
}

function holdAddress(): () => void {
  address.pendingCount += 1;
  announce();
  return () => {
    address.pendingCount -= 1;
    announce();
  };
}

function registerRoute(route: string): () => void {
  address.routes.set(route, (address.routes.get(route) ?? 0) + 1);
  return () => {
    countDown(address.routes, route);
  };
}

function countDown(counts: Map<string, number>, name: string): void {
  const count = (counts.get(name) ?? 0) - 1;
  if (count > 0) {
    counts.set(name, count);
    return;
  }
  counts.delete(name);
}

function keepKnownAddress(navigate: NavigateFunction, pathname: string, search: string): void {
  if (address.pendingCount > 0) {
    return;
  }
  const parameters = new URLSearchParams(search);
  for (const name of new Set(parameters.keys())) {
    if (name === DIALOG_PARAMETER || address.acceptedParameters.has(name)) {
      continue;
    }
    parameters.delete(name);
  }
  const routes = parameters.getAll(DIALOG_PARAMETER);
  parameters.delete(DIALOG_PARAMETER);
  for (const route of routes) {
    if (address.routes.has(route)) {
      parameters.append(DIALOG_PARAMETER, route);
    }
  }
  const kept = parameters.toString();
  const next = kept.length === 0 ? '' : `?${kept}`;
  if (next === search) {
    return;
  }
  void navigate({ hash: window.location.hash, pathname, search: next }, { replace: true });
}

function announce(): void {
  for (const listener of address.listeners) {
    listener();
  }
}

function listenToAddress(listener: () => void): () => void {
  address.listeners.add(listener);
  return () => {
    address.listeners.delete(listener);
  };
}

function currentPendingCount(): number {
  return address.pendingCount;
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

type DialogRoutingProps = { readonly children: ReactNode };
