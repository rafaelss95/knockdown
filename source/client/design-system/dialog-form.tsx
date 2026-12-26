import type { ReactNode, SubmitEvent, SyntheticEvent } from 'react';
import { useContext, useEffect, useRef, useState } from 'react';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { designText } from '#source/client/design-system/design-text';
import { Form, FormLook } from '#source/client/design-system/form';
import { FormEdit } from '#source/client/design-system/form-edit';
import { DialogLock, useIsFormBusy } from '#source/client/design-system/form-scope';
import '#source/client/design-system/dialog.css';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';

function DialogFormRoot(props: DialogFormProps): ReactNode {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitting = useRef(false);
  const lock = useContext(DialogLock);
  const isBusy = isSubmitting || props.isBusy === true;
  useEffect(() => {
    lock?.(isBusy);
  }, [isBusy, lock]);
  const edit = (event: SyntheticEvent<HTMLFormElement>): void => {
    const { target } = event;
    if (target instanceof Node && event.currentTarget.contains(target)) {
      props.onEdit?.();
    }
  };
  const submit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    event.stopPropagation();
    if (submitting.current) {
      return;
    }
    submitting.current = true;
    setIsSubmitting(true);
    try {
      await props.onSubmit(event);
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };
  return (
    <Form isBusy={isBusy} look={FormLook.DIALOG} onEdit={edit} onSubmit={submit}>
      <FormEdit value={props.onEdit ?? null}>
        <div className="dialog-scroll" inert={isBusy}>
          {props.children}
        </div>
      </FormEdit>
      <div className="dialog-footer">
        {props.note == null ? null : (
          <div className="dialog-note">
            <Paragraph size={TextSize.SMALL} tone={Emphasis.FAINT}>
              {props.note}
            </Paragraph>
          </div>
        )}
        <div className="dialog-actions">{props.actions}</div>
      </div>
    </Form>
  );
}

function DialogCancel(props: DialogCancelProps): ReactNode {
  const isBusy = useIsFormBusy();
  return (
    <Button
      disabledReason={isBusy ? designText().wait : undefined}
      look={ButtonLook.SECONDARY}
      onClick={props.onClick}
    >
      {designText().cancel}
    </Button>
  );
}

function DialogActions(props: DialogActionsProps): ReactNode {
  return <div className="dialog-actions">{props.children}</div>;
}

export const DialogForm = {
  Actions: DialogActions,
  Cancel: DialogCancel,
  Root: DialogFormRoot,
} as const;

type DialogActionsProps = { children: ReactNode };

type DialogCancelProps = { onClick: () => void };

type DialogFormProps = {
  actions: ReactNode;
  children: ReactNode;
  isBusy?: boolean | undefined;
  note?: string | undefined;
  onEdit?: (() => void) | undefined;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<unknown> | void;
};
