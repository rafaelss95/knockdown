import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { ButtonSize } from '#source/client/design-system/button';
import type { IconComponent } from '#source/client/design-system/icon';
import type { TriggerRow } from '#source/client/design-system/trigger-row';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Button, ButtonTone } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import { Dialog, DialogForm } from '#source/client/design-system/dialog';
import { DialogBody } from '#source/client/design-system/dialog-route';
import { ProblemList } from '#source/client/design-system/problem-list';
import { useNotify } from '#source/client/design-system/toast';
import { submittedForm } from '#source/client/forms';

export function FormDialog(props: FormDialogProps): ReactNode {
  const notify = useNotify();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEdited, setIsEdited] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const submitting = useRef(false);
  const isBusy = props.isSaving || isSubmitting;
  return (
    <Dialog
      description={props.description}
      isCloseBlocked={isEdited || isBusy}
      isCloseShown={false}
      isOpen={props.isOpen}
      isTriggerIconOnly={props.isTriggerIconOnly}
      onBlockedClose={() => {
        if (!isBusy) {
          setIsAsking(true);
        }
      }}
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
                <Button
                  isDisabled={isBusy}
                  onClick={() => (isEdited ? setIsAsking(true) : close())}
                  tone={ButtonTone.SECONDARY}
                >
                  {designText().cancel}
                </Button>
                <Button isBusy={isBusy} isSubmit>
                  {props.submitLabel ?? designText().save}
                </Button>
              </>
            }
            isBusy={isBusy}
            note={props.note}
            onEdit={() => setIsEdited(true)}
            onSubmit={async (event) => {
              event.stopPropagation();
              event.preventDefault();
              if (submitting.current) {
                return;
              }
              const form = submittedForm(event);
              submitting.current = true;
              setIsSubmitting(true);
              const isDone = await props.onSubmit(form).finally(() => {
                submitting.current = false;
                setIsSubmitting(false);
              });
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
    <AlertDialog
      isBusy={false}
      isOpen={props.isOpen}
      onCancel={props.onKeep}
      onConfirm={async () => {
        props.onDiscard();
        return true;
      }}
      text={designText().discardText}
      title={designText().discardTitle}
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
  doneText: string | null;
  isOpen?: boolean | undefined;
  isSaving: boolean;
  isTriggerIconOnly?: boolean | undefined;
  note?: string | undefined;
  onClose?: (() => void) | undefined;
  onOpenChange?: ((isOpen: boolean) => void) | undefined;
  onSubmit: (form: FormData) => Promise<boolean>;
  problems: readonly string[];
  route: string;
  secondaryAction?: ReactNode;
  submitLabel?: string | undefined;
  title: string;
  triggerIcon?: IconComponent | undefined;
  triggerLabel?: string | undefined;
  triggerRow?: TriggerRow | undefined;
  triggerSize?: ButtonSize | undefined;
  triggerTone?: ButtonTone | undefined;
};
