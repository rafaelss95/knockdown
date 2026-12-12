import type { ReactNode } from 'react';
import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import { useState } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import {
  Button,
  ButtonContent,
  buttonClasses,
  ButtonSize,
  ButtonLook,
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
  const cancelLook = buttonClasses(ButtonLook.SECONDARY, ButtonSize.COMPACT);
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
                <Button isBusy={props.isBusy} look={ButtonLook.DANGER} onClick={confirm}>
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
    const look = buttonClasses(ButtonLook.TEXT, ButtonSize.SMALL);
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
  children?: ReactNode;
  isBusy: boolean;
  isOpen?: boolean | undefined;
  onCancel?: (() => void) | undefined;
  onConfirm: () => Promise<boolean>;
  text: string;
  title: string;
  trigger?: AlertDialogTrigger | undefined;
};

type AlertDialogTrigger = { icon: IconComponent | null; label: string };

type AlertTriggerProps = { trigger: AlertDialogTrigger };
