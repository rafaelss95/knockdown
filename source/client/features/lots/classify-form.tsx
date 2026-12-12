import type { ReactNode } from 'react';
import type { NamedLot } from '#source/client/features/common/classified-lots';
import type { FormSubmit } from '#source/client/forms';
import type { PipelineColumn } from '#source/domain/pipeline';
import { copy, pipelineColumnLabel } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { DialogCancel, DialogForm } from '#source/client/design-system/dialog';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { LotNames } from '#source/client/features/common/classified-lots';

export function ClassifyForm(props: ClassifyFormProps): ReactNode {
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
      <LotNames lots={props.lots} />
      <SelectField
        label={copy.pipeline.stage}
        name="to"
        options={props.columns.map((column) => ({
          label: pipelineColumnLabel(column),
          value: column,
        }))}
      />
      <TextField hint={copy.pipeline.reasonHint} label={copy.common.reason} name="reason" />
      <ProblemList problems={props.problems} />
    </DialogForm>
  );
}

type ClassifyFormProps = {
  readonly columns: readonly PipelineColumn[];
  readonly isBusy: boolean;
  readonly lots: readonly NamedLot[];
  readonly onCancel: () => void;
  readonly onSubmit: (event: FormSubmit) => Promise<void>;
  readonly problems: readonly string[];
};
