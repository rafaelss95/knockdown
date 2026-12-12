import type { ReactNode } from 'react';
import type { NamedLot } from '#source/client/features/common/classified-lots';
import type { FormSubmit } from '#source/client/forms';
import type { PipelineColumn } from '#source/domain/pipeline';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { DialogCancel, DialogForm } from '#source/client/design-system/dialog';
import { ProblemList } from '#source/client/design-system/problem-list';
import { TextField } from '#source/client/design-system/text-field';
import { ClassifiedLots } from '#source/client/features/common/classified-lots';

export function ClassifyReasonForm(props: ClassifyReasonFormProps): ReactNode {
  return (
    <DialogForm
      actions={
        <>
          <DialogCancel onClick={props.onCancel} />
          <Button isBusy={props.isBusy} isSubmit>
            {copy.action.save}
          </Button>
        </>
      }
      onSubmit={props.onSubmit}
    >
      {props.column == null ? null : <ClassifiedLots column={props.column} lots={props.lots} />}
      <TextField label={copy.common.reason} name="reason" />
      <ProblemList problems={props.problems} />
    </DialogForm>
  );
}

type ClassifyReasonFormProps = {
  column: PipelineColumn | null;
  isBusy: boolean;
  lots: readonly NamedLot[];
  onCancel: () => void;
  onSubmit: (event: FormSubmit) => Promise<void>;
  problems: readonly string[];
};
