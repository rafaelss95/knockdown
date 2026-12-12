import type { ReactNode } from 'react';
import type { NamedLot } from '#source/client/features/common/classified-lots';
import type { FormSubmit } from '#source/client/forms';
import type { FunnelColumn } from '#source/domain/funnel';
import { copy, funnelColumnLabel } from '#source/client/copy';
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
        label={copy.funnel.stage}
        name="to"
        options={props.columns.map((column) => ({
          label: funnelColumnLabel(column),
          value: column,
        }))}
      />
      <TextField hint={copy.funnel.reasonHint} label={copy.common.reason} name="reason" />
      <ProblemList problems={props.problems} />
    </DialogForm>
  );
}

type ClassifyFormProps = {
  columns: readonly FunnelColumn[];
  isBusy: boolean;
  lots: readonly NamedLot[];
  onCancel: () => void;
  onSubmit: (event: FormSubmit) => Promise<void>;
  problems: readonly string[];
};
