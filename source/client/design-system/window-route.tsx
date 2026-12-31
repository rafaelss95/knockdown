import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useLatestCallback } from '#source/client/design-system/latest-callback';

const VALUE_SEPARATOR = ',';
const WindowRouterContext = createContext<WindowRouter | null>(null);

export function WindowRouterProvider(props: WindowRouterProviderProps): ReactNode {
  return <WindowRouterContext value={props.value}>{props.children}</WindowRouterContext>;
}

export function windowRoute(name: string, ...values: ReadonlyArray<string>): string {
  const value = values.map((each) => encodeURIComponent(each)).join(VALUE_SEPARATOR);
  return value.length === 0 ? name : `${name}=${value}`;
}

export function windowRouteFrom(name: string, value: string): string {
  return windowRoute(name, ...value.split(VALUE_SEPARATOR));
}

export function windowNameOf(route: string): string {
  const [name = route] = route.split('=');
  return name;
}

export function useAddressHold(): void {
  const hold = useContext(WindowRouterContext)?.hold;
  useEffect(() => hold?.(), [hold]);
}

export function useAskedValues(name: string): ReadonlyArray<string> | null {
  const routes = useContext(WindowRouterContext)?.openRoutes ?? [];
  const asked = routes.find((route) => windowNameOf(route) === name);
  if (asked == null) {
    return null;
  }
  const value = asked.slice(name.length + 1);
  return value.length === 0
    ? []
    : value.split(VALUE_SEPARATOR).map((each) => decodeURIComponent(each));
}

export function useWindowOpen(options: WindowOpenOptions): WindowOpen {
  const router = useContext(WindowRouterContext);
  const [isOwnOpen, setIsOwnOpen] = useState(false);
  const [expected, setExpected] = useState<ExpectedRoute | null>(null);
  const isControlled = options.isOpen != null;
  useControlledRoute(router, options);
  const setOpen = (isNowOpen: boolean): void => {
    if (isControlled) {
      return;
    }
    if (router == null) {
      setIsOwnOpen(isNowOpen);
      return;
    }
    setExpected({ isOpen: isNowOpen, routes: router.openRoutes });
    if (isNowOpen) {
      router.open(options.route);
      return;
    }
    router.close(options.route);
  };
  const isExpected = expected != null && expected.routes === router?.openRoutes;
  const isRouteOpen = router?.openRoutes.includes(options.route) === true;
  const isShownOpen = isExpected ? expected.isOpen : isRouteOpen;
  return { isOpen: options.isOpen ?? (router == null ? isOwnOpen : isShownOpen), setOpen };
}

function useControlledRoute(router: WindowRouter | null, options: WindowOpenOptions): void {
  const { isOpen, route } = options;
  const isFirstRun = useRef(true);
  const shownRoute = useRef<string | null>(null);
  const [isAsked, setIsAsked] = useState(false);
  const register = router?.register;
  useEffect(() => register?.(route), [register, route]);
  const changeOpen = useLatestCallback((isNowOpen: boolean): void => {
    options.onOpenChange?.(isNowOpen);
  });
  useEffect(() => {
    if (router == null || isOpen == null) {
      return;
    }
    const isFirst = isFirstRun.current;
    isFirstRun.current = false;
    if (isOpen) {
      shownRoute.current = route;
      router.open(route);
      return;
    }
    if (isFirst && !isAsked && router.openRoutes.includes(route)) {
      changeOpen(true);
      setIsAsked(true);
      return;
    }
    router.close(shownRoute.current ?? route);
  }, [changeOpen, isAsked, isOpen, route, router]);
}

type ExpectedRoute = { isOpen: boolean; routes: ReadonlyArray<string> };

export type WindowOpen = { isOpen: boolean; setOpen: (isOpen: boolean) => void };

type WindowOpenOptions = {
  isOpen?: boolean | undefined;
  onOpenChange?: ((isOpen: boolean) => void) | undefined;
  route: string;
};

export type WindowRouter = {
  close: (route: string) => void;
  hold: () => () => void;
  open: (route: string) => void;
  openRoutes: ReadonlyArray<string>;
  register: (route: string) => () => void;
};

type WindowRouterProviderProps = { children: ReactNode; value: WindowRouter };
