import type { ReactNode } from 'react';
import { useState } from 'react';
import type { ButtonSize } from '#source/client/design-system/button.tsx';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import type { TriggerRow } from '#source/client/design-system/trigger-row.tsx';
import { copy } from '#source/client/copy.ts';
import { Button, ButtonTone } from '#source/client/design-system/button.tsx';
import { ConfirmModal } from '#source/client/design-system/confirm-dialog.tsx';
import { Dialog, DialogForm } from '#source/client/design-system/dialog.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import { useNotify } from '#source/client/design-system/toast.tsx';
import { submittedForm } from '#source/client/forms.ts';

export function FormDialog(props: FormDialogProps): ReactNode {
  const notify = useNotify();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEdited, setIsEdited] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  return (
    <Dialog
      description={props.description}
      isCloseBlocked={isEdited}
      isCloseShown={false}
      isOpen={props.isOpen}
      onBlockedClose={() => setIsAsking(true)}
      onClose={() => setIsEdited(false)}
      onOpenChange={props.onOpenChange}
      title={props.title}
      isTriggerIconOnly={props.isTriggerIconOnly}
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
                <Button
                  onClick={() => (isEdited ? setIsAsking(true) : close())}
                  tone={ButtonTone.SECONDARY}
                >
                  {copy.cancel}
                </Button>
                <Button
                  isBusy={props.isSaving || isSubmitting}
                  isDisabled={props.isSubmitDisabled === true}
                  isSubmit
                >
                  {props.submitLabel}
                </Button>
              </>
            }
            onEdit={() => setIsEdited(true)}
            onSubmit={async (event) => {
              event.stopPropagation();
              const form = submittedForm(event);
              setIsSubmitting(true);
              const isDone = await props.onSubmit(form).finally(() => setIsSubmitting(false));
              if (isDone) {
                close();
                if (props.doneText != null) {
                  notify(props.doneText);
                }
              }
            }}
          >
            {props.children}
            <ProblemList problems={props.problems} />
          </DialogForm>
          <DiscardDialog
            isOpen={isAsking}
            onDiscard={() => {
              setIsAsking(false);
              close();
            }}
            onKeep={() => setIsAsking(false)}
          />
        </>
      )}
    </Dialog>
  );
}

export function DiscardDialog(props: DiscardDialogProps): ReactNode {
  return (
    <ConfirmModal
      isBusy={false}
      isOpen={props.isOpen}
      onCancel={props.onKeep}
      onConfirm={props.onDiscard}
      text={copy.discardText}
      title={copy.discardTitle}
    />
  );
}

type DiscardDialogProps = {
  isOpen: boolean;
  onDiscard: () => void;
  onKeep: () => void;
};

type FormDialogProps = {
  children: ReactNode;
  description?: string | undefined;
  doneText?: string | undefined;
  isOpen?: boolean | undefined;
  isSaving: boolean;
  isSubmitDisabled?: boolean | undefined;
  isTriggerIconOnly?: boolean | undefined;
  onOpenChange?: ((isOpen: boolean) => void) | undefined;
  onSubmit: (form: FormData) => Promise<boolean>;
  problems: readonly string[];
  secondaryAction?: ReactNode;
  submitLabel: string;
  title: string;
  triggerIcon?: IconKind | undefined;
  triggerLabel: string;
  triggerRow?: TriggerRow | undefined;
  triggerSize?: ButtonSize | undefined;
  triggerTone?: ButtonTone | undefined;
};
