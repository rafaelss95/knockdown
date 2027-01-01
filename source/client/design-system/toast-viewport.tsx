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

const toneIcons = new Map<string, ReactNode>([
  [Tone.DANGER, <AlertIcon key={Tone.DANGER} />],
  [Tone.NEUTRAL, <InformationIcon key={Tone.NEUTRAL} />],
  [Tone.SUCCESS, <CheckIcon key={Tone.SUCCESS} />],
]);

export function ToastViewport(): ReactNode {
  return (
    <Toast.Portal>
      <Toast.Viewport className="toast-viewport">
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
  );
}

function ToneIcon(props: ToneIconProps): ReactNode {
  return toneIcons.get(props.type ?? '') ?? null;
}

function ToastList(): ReactNode {
  const manager = Toast.useToastManager();
  return manager.toasts.map((toast) => (
    <Toast.Root
      className="toast"
      data-part="toast"
      data-tone={toast.type}
      key={toast.id}
      toast={toast}
    >
      <Toast.Content className="toast-content">
        <ToneIcon type={toast.type} />
        <Toast.Description className="toast-text" />
        <Tooltip label={designText().close}>
          <Toast.Close
            aria-label={designText().close}
            className="toast-close"
            data-part="toast-close"
          >
            <svg
              aria-hidden="true"
              className="toast-timer"
              data-part="toast-timer"
              viewBox="0 0 28 28"
            >
              <circle className="toast-timer-ring" cx="14" cy="14" pathLength="1" r="13" />
            </svg>
            <CloseIcon />
          </Toast.Close>
        </Tooltip>
      </Toast.Content>
    </Toast.Root>
  ));
}

type ToneIconProps = { type: string | undefined };
