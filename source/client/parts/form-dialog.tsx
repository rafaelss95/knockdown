import type { ReactNode } from 'react';
import type { ButtonSize } from '#source/client/parts/button.tsx';
import type { IconKind } from '#source/client/parts/icon.tsx';
import { copy } from '#source/client/copy.ts';
import { submittedForm } from '#source/client/forms.ts';
import { Button, ButtonTone } from '#source/client/parts/button.tsx';
import { Dialog } from '#source/client/parts/dialog.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useNotify } from '#source/client/parts/toast.tsx';

export function FormDialog(props: FormDialogProps): ReactNode {
  const notify = useNotify();
  return (
    <Dialog
      description={props.description}
      isCloseShown={false}
      title={props.title}
      triggerContent={props.triggerContent}
      triggerIcon={props.triggerIcon}
      triggerLabel={props.triggerLabel}
      triggerSize={props.triggerSize}
      triggerTone={props.triggerTone}
    >
      {(close) => (
        <form
          className="dialog-form"
          onSubmit={async (event) => {
            event.stopPropagation();
            const form = submittedForm(event);
            if (await props.onSubmit(form)) {
              close();
              if (props.doneText != null) {
                notify(props.doneText);
              }
            }
          }}
        >
          {props.children}
          <ProblemList problems={props.problems} />
          <div className="dialog-actions">
            {props.secondaryAction}
            <Button onClick={close} tone={ButtonTone.SECONDARY}>
              {copy.cancel}
            </Button>
            <Button isBusy={props.isSaving} isDisabled={props.isSaving} isSubmit>
              {props.submitLabel}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

type FormDialogProps = {
  children: ReactNode;
  description?: string | undefined;
  doneText?: string | undefined;
  isSaving: boolean;
  onSubmit: (form: FormData) => Promise<boolean>;
  problems: readonly string[];
  secondaryAction?: ReactNode;
  submitLabel: string;
  title: string;
  triggerContent?: ReactNode;
  triggerIcon?: IconKind | undefined;
  triggerLabel: string;
  triggerSize?: ButtonSize | undefined;
  triggerTone?: ButtonTone | undefined;
};
