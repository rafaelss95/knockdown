import type { ReactNode } from 'react';
import { Toast } from '@base-ui/react/toast';
import { lazy, Suspense } from 'react';
import { Tone } from '#source/client/design-system/tone';

export const TOAST_TIMEOUT_IN_MILLISECONDS = 5000;
const TOAST_LIMIT = 3;
const ToastViewport = lazy(async () => {
  const { ToastViewport: shown } = await import('#source/client/design-system/toast-viewport');
  return { default: shown };
});

export function ToastProvider(props: ToastProviderProps): ReactNode {
  return (
    <Toast.Provider limit={TOAST_LIMIT} timeout={TOAST_TIMEOUT_IN_MILLISECONDS}>
      {props.children}
      <ToastHost />
    </Toast.Provider>
  );
}

export function useNotify(): (text: string, tone?: Tone) => void {
  const manager = Toast.useToastManager();
  return (text, tone = Tone.SUCCESS) => {
    manager.add({ description: text, type: tone });
  };
}

function ToastHost(): ReactNode {
  const manager = Toast.useToastManager();
  if (manager.toasts.length === 0) {
    return null;
  }
  return (
    <Suspense fallback={null}>
      <ToastViewport />
    </Suspense>
  );
}

type ToastProviderProps = { children: ReactNode };
