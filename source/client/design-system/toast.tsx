import type { ReactNode } from 'react';
import { Toast } from '@base-ui/react/toast';
import { designText } from '#source/client/design-system/design-text';
import {
  AlertIcon,
  CheckIcon,
  CloseIcon,
  InformationIcon,
} from '#source/client/design-system/icon';
import '#source/client/design-system/toast.css';
import { Tone } from '#source/client/design-system/tone';
import { Tooltip } from '#source/client/design-system/tooltip';

export const TOAST_TIMEOUT_IN_MILLISECONDS = 5000;
const TOAST_LIMIT = 3;
const toneIcons = new Map<string, ReactNode>([
  [Tone.DANGER, <AlertIcon key={Tone.DANGER} />],
  [Tone.NEUTRAL, <InformationIcon key={Tone.NEUTRAL} />],
  [Tone.SUCCESS, <CheckIcon key={Tone.SUCCESS} />],
]);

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

export function useNotify(): (text: string, tone?: Tone) => void {
  const manager = Toast.useToastManager();
  return (text, tone = Tone.SUCCESS) => {
    manager.add({ description: text, type: tone });
  };
}

function ToneIcon(props: ToneIconProps): ReactNode {
  return toneIcons.get(props.type ?? '') ?? null;
}

function ToastList(): ReactNode {
  const manager = Toast.useToastManager();
  return manager.toasts.map((toast) => (
    <Toast.Root className="toast" data-tone={toast.type} key={toast.id} toast={toast}>
      <Toast.Content className="toast-content">
        <ToneIcon type={toast.type} />
        <Toast.Description className="toast-text" />
        <Tooltip label={designText().close}>
          <Toast.Close aria-label={designText().close} className="toast-close">
            <svg aria-hidden="true" className="toast-timer" viewBox="0 0 28 28">
              <circle className="toast-timer-ring" cx="14" cy="14" pathLength="1" r="13" />
            </svg>
            <CloseIcon />
          </Toast.Close>
        </Tooltip>
      </Toast.Content>
    </Toast.Root>
  ));
}

type ToastProviderProps = { children: ReactNode };

type ToneIconProps = { type: string | undefined };
