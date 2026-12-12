import type { ReactNode, RefObject } from 'react';
import { createContext, Suspense, useContext, useEffect, useRef, useState } from 'react';
import { ListSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';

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
  const isCoarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia(COARSE_POINTER_QUERY).matches;
  if (popup == null || isCoarsePointer) {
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
  return { isOpen: options.isOpen ?? (route == null ? isOwnOpen : isShownOpen), setOpen };
}

type DialogOpen = { readonly isOpen: boolean; readonly setOpen: (isOpen: boolean) => void };

type DialogOpenOptions = {
  readonly isOpen: boolean | undefined;
  readonly onOpenChange: ((isOpen: boolean) => void) | undefined;
  readonly route: string | null;
};

type DialogBodyProps = { readonly children: ReactNode };

export type DialogRouter = {
  readonly close: (route: string) => void;
  readonly hold: () => () => void;
  readonly open: (route: string) => void;
  readonly openRoutes: readonly string[];
  readonly register: (route: string) => () => void;
};

type DialogRouterProviderProps = { readonly children: ReactNode; readonly value: DialogRouter };

type ExpectedRoute = { readonly isOpen: boolean; readonly routes: readonly string[] };
