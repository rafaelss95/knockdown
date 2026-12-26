import type { ReactNode, RefObject } from 'react';
import { createContext, Suspense, useContext, useEffect, useRef, useState } from 'react';
import { useLatestCallback } from '#source/client/design-system/latest-callback';
import { ListSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { matchesMedia } from '#source/client/design-system/view-preference';

const COARSE_POINTER_QUERY = '(pointer: coarse)';
const FIELD_SELECTOR = [
  'input:not([type="hidden"]):not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[role="combobox"]:not([aria-disabled="true"])',
].join(', ');
const LOADING_COLUMN_COUNT = 2;
const LOADING_ROW_COUNT = 3;
const DialogRouterContext = createContext<DialogRouter | null>(null);
export const DialogPopupContext = createContext<RefObject<HTMLElement | null> | null>(null);

export function DialogRouterProvider(props: DialogRouterProviderProps): ReactNode {
  return <DialogRouterContext value={props.value}>{props.children}</DialogRouterContext>;
}

export function DialogBody(props: DialogBodyProps): ReactNode {
  return (
    <Suspense fallback={<DialogLoading />}>
      {props.children}
      <FirstFieldFocus />
    </Suspense>
  );
}

export function firstField(popup: HTMLElement | null): HTMLElement | null {
  if (popup == null || matchesMedia(COARSE_POINTER_QUERY)) {
    return null;
  }
  return popup.querySelector<HTMLElement>(FIELD_SELECTOR);
}

function FirstFieldFocus(): ReactNode {
  const popup = useContext(DialogPopupContext);
  useEffect(() => {
    const field = firstField(popup?.current ?? null);
    const active = document.activeElement;
    if (field == null || (active instanceof HTMLElement && active.matches(FIELD_SELECTOR))) {
      return;
    }
    field.focus();
  }, [popup]);
  return null;
}

function DialogLoading(): ReactNode {
  const hold = useContext(DialogRouterContext)?.hold;
  useEffect(() => hold?.(), [hold]);
  return (
    <ListSkeleton
      columnCount={LOADING_COLUMN_COUNT}
      rowCount={LOADING_ROW_COUNT}
      variant={SkeletonVariant.FORM}
    />
  );
}

export function dialogRoute(name: string, id: string): string {
  return `${name}.${id}`;
}

export function useDialogOpen(options: DialogOpenOptions): DialogOpen {
  const router = useContext(DialogRouterContext);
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

function useControlledRoute(router: DialogRouter | null, options: DialogOpenOptions): void {
  const { isOpen, route } = options;
  const isFirstRun = useRef(true);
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
      router.open(route);
      return;
    }
    if (isFirst && router.openRoutes.includes(route)) {
      changeOpen(true);
      return;
    }
    router.close(route);
  }, [changeOpen, isOpen, route, router]);
}

export type DialogOpen = { isOpen: boolean; setOpen: (isOpen: boolean) => void };

type DialogOpenOptions = {
  isOpen?: boolean | undefined;
  onOpenChange?: ((isOpen: boolean) => void) | undefined;
  route: string;
};

type DialogBodyProps = { children: ReactNode };

export type DialogRouter = {
  close: (route: string) => void;
  hold: () => () => void;
  open: (route: string) => void;
  openRoutes: ReadonlyArray<string>;
  register: (route: string) => () => void;
};

type DialogRouterProviderProps = { children: ReactNode; value: DialogRouter };

type ExpectedRoute = { isOpen: boolean; routes: ReadonlyArray<string> };
