import type { ReactNode } from 'react';
import { useState } from 'react';
import type { ButtonSize, ButtonTone } from '#source/client/design-system/button';
import type { IconComponent } from '#source/client/design-system/icon';
import type { TriggerRow } from '#source/client/design-system/trigger-row';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Button } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import { Dialog, DialogCancel, DialogForm } from '#source/client/design-system/dialog';
import { DialogBody } from '#source/client/design-system/dialog-route';
import { ProblemList } from '#source/client/design-system/problem-list';
import { useNotify } from '#source/client/design-system/toast';
import { submittedForm } from '#source/client/forms';

export function FormDialog(props: FormDialogProps): ReactNode {
  const notify = useNotify();
  const [isEdited, setIsEdited] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  return (
    <Dialog
      description={props.description}
      isCloseBlocked={isEdited}
      isCloseShown={false}
      isOpen={props.isOpen}
      isTriggerIconOnly={props.isTriggerIconOnly}
      onBlockedClose={() => setIsAsking(true)}
      onClose={() => {
        setIsEdited(false);
        props.onClose?.();
      }}
      onOpenChange={props.onOpenChange}
      route={props.route}
      title={props.title}
      triggerIcon={props.triggerIcon}
      triggerLabel={props.triggerLabel}
      triggerRow={props.triggerRow}
      triggerSize={props.triggerSize}
      triggerTone={props.triggerTone}
    >
      {(close) => (
        <>
          <DialogForm
            actions={
              <>
                {props.secondaryAction}
                <DialogCancel onClick={() => (isEdited ? setIsAsking(true) : close())} />
                <Button isBusy={props.isSaving} isSubmit>
                  {props.submitLabel ?? designText().save}
                </Button>
              </>
            }
            isBusy={props.isSaving}
            note={props.note}
            onEdit={() => setIsEdited(true)}
            onSubmit={async (event) => {
              const isDone = await props.onSubmit(submittedForm(event));
              if (isDone) {
                close();
                if (props.doneText !== null) {
                  notify(props.doneText);
                }
              }
            }}
          >
            <DialogBody>{props.children}</DialogBody>
            <ProblemList problems={props.problems} />
          </DialogForm>
          <DiscardDialog isOpen={isAsking} onDiscard={close} onHide={() => setIsAsking(false)} />
        </>
      )}
    </Dialog>
  );
}

export function DiscardDialog(props: DiscardDialogProps): ReactNode {
  return (
    <AlertDialog
      isBusy={false}
      isOpen={props.isOpen}
      onCancel={props.onHide}
      onConfirm={async () => {
        props.onHide();
        props.onDiscard();
        return true;
      }}
      text={designText().discardText}
      title={designText().discardTitle}
    />
  );
}

type DiscardDialogProps = {
  readonly isOpen: boolean;
  readonly onDiscard: () => void;
  readonly onHide: () => void;
};

type FormDialogProps = {
  readonly children: ReactNode;
  readonly description?: string | undefined;
  readonly doneText: string | null;
  readonly isOpen?: boolean | undefined;
  readonly isSaving: boolean;
  readonly isTriggerIconOnly?: boolean | undefined;
  readonly note?: string | undefined;
  readonly onClose?: (() => void) | undefined;
  readonly onOpenChange?: ((isOpen: boolean) => void) | undefined;
  readonly onSubmit: (form: FormData) => Promise<boolean>;
  readonly problems: readonly string[];
  readonly route: string;
  readonly secondaryAction?: ReactNode;
  readonly submitLabel?: string | undefined;
  readonly title: string;
  readonly triggerIcon?: IconComponent | undefined;
  readonly triggerLabel?: string | undefined;
  readonly triggerRow?: TriggerRow | undefined;
  readonly triggerSize?: ButtonSize | undefined;
  readonly triggerTone?: ButtonTone | undefined;
};
