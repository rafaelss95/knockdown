import type { ReactNode } from 'react';
import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import { useState } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import {
  Button,
  ButtonContent,
  buttonLook,
  ButtonSize,
  ButtonTone,
} from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import { Tooltip } from '#source/client/design-system/tooltip';
import '#source/client/design-system/button.css';
import '#source/client/design-system/dialog.css';

export function AlertDialog(props: AlertDialogProps): ReactNode {
  const [isOwnOpen, setIsOwnOpen] = useState(false);
  const isOpen = props.isOpen ?? isOwnOpen;
  const changeOpen = (isNowOpen: boolean): void => {
    setIsOwnOpen(isNowOpen);
    if (!isNowOpen) {
      props.onCancel?.();
    }
  };
  const confirm = async (): Promise<void> => {
    if (await props.onConfirm()) {
      setIsOwnOpen(false);
    }
  };
  const cancelLook = buttonLook(ButtonTone.SECONDARY, ButtonSize.COMPACT);
  return (
    <BaseAlertDialog.Root onOpenChange={changeOpen} open={isOpen}>
      {props.trigger == null ? null : <AlertTrigger trigger={props.trigger} />}
      <BaseAlertDialog.Portal>
        <BaseAlertDialog.Backdrop className="dialog-backdrop" data-look="alert" forceRender />
        <BaseAlertDialog.Viewport className="dialog-viewport" data-look="alert">
          <BaseAlertDialog.Popup className="dialog" data-look="alert">
            <header className="dialog-head">
              <BaseAlertDialog.Title className="dialog-title">{props.title}</BaseAlertDialog.Title>
            </header>
            <div className="dialog-body">
              <BaseAlertDialog.Description className="dialog-description">
                {props.text}
              </BaseAlertDialog.Description>
              {props.children}
              <div className="dialog-actions">
                <BaseAlertDialog.Close className={cancelLook.className} data-size={cancelLook.size}>
                  {designText().cancel}
                </BaseAlertDialog.Close>
                <Button isBusy={props.isBusy} onClick={confirm} tone={ButtonTone.DANGER}>
                  {designText().confirm}
                </Button>
              </div>
            </div>
          </BaseAlertDialog.Popup>
        </BaseAlertDialog.Viewport>
      </BaseAlertDialog.Portal>
    </BaseAlertDialog.Root>
  );
}

function AlertTrigger(props: AlertTriggerProps): ReactNode {
  if (props.trigger.icon == null) {
    const look = buttonLook(ButtonTone.TEXT, ButtonSize.SMALL);
    return (
      <BaseAlertDialog.Trigger className={look.className} data-size={look.size}>
        <ButtonContent>{props.trigger.label}</ButtonContent>
      </BaseAlertDialog.Trigger>
    );
  }
  return (
    <Tooltip label={props.trigger.label}>
      <BaseAlertDialog.Trigger aria-label={props.trigger.label} className="icon-action">
        <props.trigger.icon />
      </BaseAlertDialog.Trigger>
    </Tooltip>
  );
}

type AlertDialogProps = {
  readonly children?: ReactNode;
  readonly isBusy: boolean;
  readonly isOpen?: boolean | undefined;
  readonly onCancel?: (() => void) | undefined;
  readonly onConfirm: () => Promise<boolean>;
  readonly text: string;
  readonly title: string;
  readonly trigger?: AlertDialogTrigger | undefined;
};

type AlertDialogTrigger = { readonly icon: IconComponent | null; readonly label: string };

type AlertTriggerProps = { readonly trigger: AlertDialogTrigger };
