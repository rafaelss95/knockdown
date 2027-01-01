import type { ReactNode, RefObject } from 'react';
import { createContext, Suspense, useContext, useEffect } from 'react';
import { ListSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { matchesMedia } from '#source/client/design-system/view-preference';
import { useAddressHold } from '#source/client/design-system/window-route';

const COARSE_POINTER_QUERY = '(pointer: coarse)';
const FIELD_SELECTOR = [
  'input:not([type="hidden"]):not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[role="combobox"]:not([aria-disabled="true"])',
].join(', ');
export const DialogPopupContext = createContext<RefObject<HTMLElement | null> | null>(null);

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
  useAddressHold();
  return <ListSkeleton columnCount={2} rowCount={3} variant={SkeletonVariant.FORM} />;
}

type DialogBodyProps = { children: ReactNode };
