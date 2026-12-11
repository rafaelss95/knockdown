import type { ReactNode } from 'react';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import { Box, BoxLook } from '#source/client/design-system/box.tsx';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { designText } from '#source/client/design-system/design-text.ts';
import { Dialog } from '#source/client/design-system/dialog.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';

export function ConfirmDialog(props: ConfirmDialogProps): ReactNode {
  return (
    <Dialog
      isCloseShown={false}
      isTriggerIconOnly={props.triggerIcon != null}
      title={props.title}
      triggerIcon={props.triggerIcon}
      triggerLabel={props.triggerLabel}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.TEXT}
    >
      {(close) => (
        <ConfirmBody
          isBusy={props.isBusy}
          onCancel={close}
          onConfirm={async () => {
            if (await props.onConfirm()) {
              close();
            }
          }}
          text={props.text}
        />
      )}
    </Dialog>
  );
}

export function ConfirmModal(props: ConfirmModalProps): ReactNode {
  return (
    <Dialog
      isCloseShown={false}
      isOpen={props.isOpen}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          props.onCancel();
        }
      }}
      title={props.title}
    >
      <ConfirmBody
        isBusy={props.isBusy}
        onCancel={props.onCancel}
        onConfirm={props.onConfirm}
        text={props.text}
      />
    </Dialog>
  );
}

function ConfirmBody(props: ConfirmBodyProps): ReactNode {
  return (
    <Box look={BoxLook.CONFIRM}>
      <Paragraph size={TextSize.MEDIUM} tone={TextTone.SOFT}>
        {props.text}
      </Paragraph>
      <Box look={BoxLook.DIALOG_ACTIONS}>
        <Button onClick={props.onCancel} tone={ButtonTone.SECONDARY}>
          {designText().cancel}
        </Button>
        <Button isBusy={props.isBusy} onClick={props.onConfirm} tone={ButtonTone.DANGER}>
          {designText().confirm}
        </Button>
      </Box>
    </Box>
  );
}

type ConfirmBodyProps = {
  isBusy: boolean;
  onCancel: () => void;
  onConfirm: () => unknown;
  text: string;
};

type ConfirmDialogProps = {
  isBusy: boolean;
  onConfirm: () => Promise<boolean>;
  text: string;
  title: string;
  triggerIcon?: IconKind | undefined;
  triggerLabel: string;
};

type ConfirmModalProps = {
  isBusy: boolean;
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => unknown;
  text: string;
  title: string;
};
