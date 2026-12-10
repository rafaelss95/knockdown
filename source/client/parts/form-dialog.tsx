import type { ReactNode } from 'react';
import type { ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import type { IconKind } from '#source/client/parts/icon.tsx';
import { submittedForm } from '#source/client/forms.ts';
import { Button } from '#source/client/parts/button.tsx';
import { Dialog } from '#source/client/parts/dialog.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';

export function FormDialog(props: FormDialogProps): ReactNode {
  return (
    <Dialog
      description={props.description}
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
            const form = submittedForm(event);
            if (await props.onSubmit(form)) {
              close();
            }
          }}
        >
          {props.children}
          <ProblemList problems={props.problems} />
          <div className="dialog-actions">
            <Button isBusy={props.isSaving} isDisabled={props.isSaving} isSubmit>
              {props.submitLabel}
            </Button>
            {props.secondaryAction}
          </div>
        </form>
      )}
    </Dialog>
  );
}

type FormDialogProps = {
  children: ReactNode;
  description?: string | undefined;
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
