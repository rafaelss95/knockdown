import type { ReactNode } from 'react';
import type { ButtonSize, ButtonLook } from '#source/client/design-system/button';
import type { DiscardQuestion } from '#source/client/design-system/discard-question';
import type { IconComponent } from '#source/client/design-system/icon';
import type { TriggerRow } from '#source/client/design-system/trigger-row';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Button } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import { Dialog } from '#source/client/design-system/dialog';
import { DialogForm } from '#source/client/design-system/dialog-form';
import { DialogBody } from '#source/client/design-system/dialog-route';
import { useDiscardQuestion } from '#source/client/design-system/discard-question';
import { ProblemList } from '#source/client/design-system/problem-list';
import { useNotify } from '#source/client/design-system/toast';
import { submittedForm } from '#source/client/forms';

export function FormDialog(props: FormDialogProps): ReactNode {
  const question = useDiscardQuestion();
  return (
    <Dialog
      description={props.description}
      isCloseBlocked={question.isEdited}
      isCloseShown={false}
      isOpen={props.isOpen}
      isTriggerIconOnly={props.isTriggerIconOnly}
      onBlockedClose={question.handleAsk}
      onClose={() => {
        question.handleClosed();
        props.onClose?.();
      }}
      onOpenChange={props.onOpenChange}
      route={props.route}
      title={props.title}
      triggerIcon={props.triggerIcon}
      triggerLabel={props.triggerLabel}
      triggerLook={props.triggerLook}
      triggerRow={props.triggerRow}
      triggerSize={props.triggerSize}
    >
      {(close) => (
        <>
          <EditedForm
            form={props}
            onCancel={question.isEdited ? question.handleAsk : close}
            onDone={close}
            onEdit={question.handleEdit}
          />
          <DiscardDialog onDiscard={close} question={question} />
        </>
      )}
    </Dialog>
  );
}

function EditedForm(props: EditedFormProps): ReactNode {
  const { form } = props;
  const notify = useNotify();
  return (
    <DialogForm.Root
      actions={
        <>
          {form.secondaryAction}
          <DialogForm.Cancel onClick={props.onCancel} />
          <Button isBusy={form.isSaving} isSubmit>
            {form.submitLabel ?? designText().save}
          </Button>
        </>
      }
      isBusy={form.isSaving}
      note={form.note}
      onEdit={props.onEdit}
      onSubmit={async (event) => {
        const isDone = await form.onSubmit(submittedForm(event));
        if (isDone) {
          props.onDone();
          if (form.doneText != null) {
            notify(form.doneText);
          }
        }
      }}
    >
      <DialogBody>{form.children}</DialogBody>
      <ProblemList problems={form.problems} />
    </DialogForm.Root>
  );
}

export function DiscardDialog(props: DiscardDialogProps): ReactNode {
  return (
    <AlertDialog
      isBusy={false}
      isOpen={props.question.isAsking}
      onCancel={props.question.handleHide}
      onConfirm={() => {
        props.question.handleHide();
        props.onDiscard();
        return Promise.resolve(true);
      }}
      text={designText().discardText}
      title={designText().discardTitle}
    />
  );
}

type DiscardDialogProps = { onDiscard: () => void; question: DiscardQuestion };

type EditedFormProps = {
  form: FormDialogProps;
  onCancel: () => void;
  onDone: () => void;
  onEdit: () => void;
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
  problems: ReadonlyArray<string>;
  route: string;
  secondaryAction?: ReactNode;
  submitLabel?: string | undefined;
  title: string;
  triggerIcon?: IconComponent | undefined;
  triggerLabel?: string | undefined;
  triggerLook?: ButtonLook | undefined;
  triggerRow?: TriggerRow | undefined;
  triggerSize?: ButtonSize | undefined;
};
