import type { ReactNode } from 'react';
import { Toast } from '@base-ui/react/toast';
import { designText } from '#source/client/design-system/design-text.ts';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

const TOAST_TIMEOUT_IN_MILLISECONDS = 4000;
const TOAST_LIMIT = 3;

export function ToastProvider(props: ToastProviderProps): ReactNode {
  return (
    <Toast.Provider limit={TOAST_LIMIT} timeout={TOAST_TIMEOUT_IN_MILLISECONDS}>
      {props.children}
      <Toast.Portal>
        <Toast.Viewport className="toast-viewport">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

export function useNotify(): (text: string) => void {
  const manager = Toast.useToastManager();
  return (text) => {
    manager.add({ description: text });
  };
}

function ToastList(): ReactNode {
  const manager = Toast.useToastManager();
  return manager.toasts.map((toast) => (
    <Toast.Root className="toast" key={toast.id} toast={toast}>
      <Icon kind={IconKind.CHECK} />
      <Toast.Description className="toast-text" />
      <Toast.Close aria-label={designText().close} className="toast-close">
        <Icon kind={IconKind.CLOSE} />
      </Toast.Close>
    </Toast.Root>
  ));
}

type ToastProviderProps = {
  children: ReactNode;
};
