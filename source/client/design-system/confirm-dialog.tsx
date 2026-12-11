import type { ReactNode } from 'react';
import type { IconComponent } from '#source/client/design-system/icon';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import { DialogActions } from '#source/client/design-system/dialog';
import { DialogFrame } from '#source/client/design-system/dialog-frame';
import { Space, Stack } from '#source/client/design-system/layout';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';

export function ConfirmDialog(props: ConfirmDialogProps): ReactNode {
  return (
    <DialogFrame
      isCloseShown={false}
      isTriggerIconOnly={props.triggerIcon != null}
      route={null}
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
    </DialogFrame>
  );
}

export function ConfirmModal(props: ConfirmModalProps): ReactNode {
  return (
    <DialogFrame
      isCloseShown={false}
      isOpen={props.isOpen}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          props.onCancel();
        }
      }}
      route={null}
      title={props.title}
    >
      <ConfirmBody
        isBusy={props.isBusy}
        onCancel={props.onCancel}
        onConfirm={props.onConfirm}
        text={props.text}
      />
    </DialogFrame>
  );
}

function ConfirmBody(props: ConfirmBodyProps): ReactNode {
  return (
    <Stack gap={Space.LARGE}>
      <Paragraph size={TextSize.MEDIUM} tone={TextTone.SOFT}>
        {props.text}
      </Paragraph>
      <DialogActions>
        <Button onClick={props.onCancel} tone={ButtonTone.SECONDARY}>
          {designText().cancel}
        </Button>
        <Button isBusy={props.isBusy} onClick={props.onConfirm} tone={ButtonTone.DANGER}>
          {designText().confirm}
        </Button>
      </DialogActions>
    </Stack>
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
  triggerIcon?: IconComponent | undefined;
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
