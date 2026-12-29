import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router';
import type { DialogRouter } from '#source/client/design-system/dialog-route';
import type { Navigate } from '#source/client/navigate';
import { dialogRoute, DialogRouterProvider } from '#source/client/design-system/dialog-route';
import { useNavigate } from '#source/client/navigate';
import { Store, useStore } from '#source/client/store';
import { DialogName } from '#source/contract/app-addresses';

const SETTLE_DELAY_IN_MILLISECONDS = 0;
const dialogNames: ReadonlyArray<string> = Object.values(DialogName);
const address = {
  acceptedParameters: new Map<string, number>(),
  routes: new Map<string, number>(),
};
const pendingWork = new Store(0);

export function DialogRouting(props: DialogRoutingProps): ReactNode {
  const location = useLocation();
  const navigate = useNavigate();
  const pendingCount = useStore(pendingWork);
  const router = useMemo<DialogRouter>(
    () => ({
      close: (route): void => {
        changeDialogs(navigate, (routes) => routes.filter((each) => each !== route));
      },
      hold: holdAddress,
      open: (route): void => {
        changeDialogs(navigate, (routes) => (routes.includes(route) ? routes : [...routes, route]));
      },
      openRoutes: openDialogRoutes(location.search),
      register: registerRoute,
    }),
    [location.search, navigate],
  );
  useEffect(() => {
    if (pendingCount > 0) {
      return;
    }
    const timer = setTimeout(() => {
      keepKnownAddress(navigate, location.pathname, location.search);
    }, SETTLE_DELAY_IN_MILLISECONDS);
    return (): void => {
      clearTimeout(timer);
    };
  }, [location.pathname, location.search, navigate, pendingCount]);
  return <DialogRouterProvider value={router}>{props.children}</DialogRouterProvider>;
}

export function useAcceptedParameters(names: ReadonlyArray<string>): void {
  const key = names.join('\n');
  useEffect(() => {
    const accepted = key.split('\n');
    for (const name of accepted) {
      address.acceptedParameters.set(name, (address.acceptedParameters.get(name) ?? 0) + 1);
    }
    return (): void => {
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
    return holdAddress();
  }, [isPending]);
}

function holdAddress(): () => void {
  pendingWork.change(pendingWork.current() + 1);
  return () => {
    pendingWork.change(pendingWork.current() - 1);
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

function keepKnownAddress(navigate: Navigate, pathname: string, search: string): void {
  if (pendingWork.current() > 0) {
    return;
  }
  const parameters = [...pageParameters(search)].filter(([name, value]) =>
    isAcceptedParameter(name, value),
  );
  const routes = openDialogRoutes(search).filter((route) => address.routes.has(route));
  const next = addressSearch(new URLSearchParams(parameters), routes);
  if (next === search) {
    return;
  }
  navigate({ hash: location.hash, pathname, search: next }, { replace: true });
}

function isAcceptedParameter(name: string, value: string): boolean {
  return (
    address.acceptedParameters.has(name) ||
    address.acceptedParameters.has(acceptedValue(name, value))
  );
}

export function acceptedValue(name: string, value: string): string {
  return `${name}=${value}`;
}

export function pageSearch(search: string): string {
  return addressSearch(pageParameters(search), []);
}

export function pageParameters(search: string): URLSearchParams {
  const parameters = new URLSearchParams(search);
  for (const name of dialogNames) {
    parameters.delete(name);
  }
  return parameters;
}

export function dialogSearch(route: string): string {
  return addressSearch(new URLSearchParams(), [route]);
}

export function addressSearch(parameters: URLSearchParams, routes: ReadonlyArray<string>): string {
  const text = [String(parameters), ...routes].filter((part) => part.length > 0).join('&');
  return text.length === 0 ? '' : `?${text}`;
}

export function openDialogRoutes(search: string): ReadonlyArray<string> {
  const routes = [...new URLSearchParams(search)].flatMap(([name, value]) => {
    if (!dialogNames.includes(name)) {
      return [];
    }
    return [value.length === 0 ? name : dialogRoute(name, value)];
  });
  return [...new Set(routes)];
}

export function useCloseEveryDialog(): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    changeDialogs(navigate, () => []);
  }, [navigate]);
}

function changeDialogs(
  navigate: Navigate,
  change: (routes: ReadonlyArray<string>) => ReadonlyArray<string>,
): void {
  const routes = openDialogRoutes(location.search);
  const next = change(routes);
  if (next.length === routes.length && next.every((route, index) => route === routes[index])) {
    return;
  }
  navigate(
    {
      hash: location.hash,
      pathname: location.pathname,
      search: addressSearch(pageParameters(location.search), next),
    },
    { replace: true },
  );
}

type DialogRoutingProps = { children: ReactNode };
