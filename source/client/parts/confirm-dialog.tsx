import type { ReactNode } from 'react';
import { copy } from '#source/client/copy.ts';
import { Button, ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { Dialog } from '#source/client/parts/dialog.tsx';

export function ConfirmDialog(props: ConfirmDialogProps): ReactNode {
  return (
    <Dialog
      isCloseShown={false}
      title={props.title}
      triggerLabel={props.triggerLabel}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.TEXT}
    >
      {(close) => (
        <div className="dialog-form">
          <p className="dialog-text">{props.text}</p>
          <div className="dialog-actions">
            <Button onClick={close} tone={ButtonTone.SECONDARY}>
              {copy.goBack}
            </Button>
            <Button
              isBusy={props.isBusy}
              isDisabled={props.isBusy}
              onClick={async () => {
                if (await props.onConfirm()) {
                  close();
                }
              }}
              tone={ButtonTone.DANGER}
            >
              {props.confirmLabel}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

type ConfirmDialogProps = {
  confirmLabel: string;
  isBusy: boolean;
  onConfirm: () => Promise<boolean>;
  text: string;
  title: string;
  triggerLabel: string;
};
