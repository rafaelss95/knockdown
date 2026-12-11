import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

const DialogRouterContext = createContext<DialogRouter | null>(null);

export function DialogRouterProvider(props: DialogRouterProviderProps): ReactNode {
  return <DialogRouterContext value={props.value}>{props.children}</DialogRouterContext>;
}

export function dialogRoute(name: string, id: string): string {
  return `${name}.${id}`;
}

export function useDialogOpen(options: DialogOpenOptions): DialogOpen {
  const router = useContext(DialogRouterContext);
  const [isOwnOpen, setIsOwnOpen] = useState(false);
  const [expected, setExpected] = useState<ExpectedRoute | null>(null);
  const route = router == null ? null : options.route;
  const isRouteOpen = route != null && router != null && router.openRoutes.includes(route);
  const isControlled = options.isOpen != null;
  const isControlledOpen = options.isOpen === true;
  const isFirstRun = useRef(true);
  const latestOpenChange = useRef(options.onOpenChange);
  const register = router?.register;
  useEffect(() => {
    if (route == null || register == null) {
      return;
    }
    return register(route);
  }, [register, route]);
  useEffect(() => {
    latestOpenChange.current = options.onOpenChange;
  });
  useEffect(() => {
    if (route == null || router == null || !isControlled) {
      return;
    }
    const isFirst = isFirstRun.current;
    isFirstRun.current = false;
    if (isControlledOpen) {
      router.open(route);
      return;
    }
    if (isFirst && router.openRoutes.includes(route)) {
      latestOpenChange.current?.(true);
      return;
    }
    router.close(route);
  }, [isControlled, isControlledOpen, route, router]);
  const setOpen = (isNowOpen: boolean): void => {
    if (isControlled) {
      return;
    }
    if (route == null || router == null) {
      setIsOwnOpen(isNowOpen);
      return;
    }
    setExpected({ isOpen: isNowOpen, routes: router.openRoutes });
    if (isNowOpen) {
      router.open(route);
      return;
    }
    router.close(route);
  };
  const isExpected = expected != null && expected.routes === router?.openRoutes;
  const isShownOpen = isExpected ? expected.isOpen : isRouteOpen;
  return {
    isOpen: options.isOpen ?? (route == null ? isOwnOpen : isShownOpen),
    setOpen,
  };
}

type DialogOpen = {
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
};

type DialogOpenOptions = {
  isOpen: boolean | undefined;
  onOpenChange: ((isOpen: boolean) => void) | undefined;
  route: string | null;
};

export type DialogRouter = {
  close: (route: string) => void;
  open: (route: string) => void;
  openRoutes: readonly string[];
  register: (route: string) => () => void;
};

type DialogRouterProviderProps = {
  children: ReactNode;
  value: DialogRouter;
};

type ExpectedRoute = {
  isOpen: boolean;
  routes: readonly string[];
};
