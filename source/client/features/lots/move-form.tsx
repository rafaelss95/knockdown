import type { ReactNode } from 'react';
import type { NamedLot } from '#source/client/features/common/moved-lots';
import type { FormSubmit } from '#source/client/forms';
import type { FunnelColumn } from '#source/domain/funnel';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { DialogForm } from '#source/client/design-system/dialog-form';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { LotNames } from '#source/client/features/common/moved-lots';
import { optionsOf } from '#source/client/features/common/select-options';
import { funnelColumnLabel } from '#source/client/texts/group-labels';
import { textLimits, TextKind } from '#source/domain/field-limits';

export function MoveForm(props: MoveFormProps): ReactNode {
  return (
    <DialogForm.Root
      actions={
        <>
          <DialogForm.Cancel onClick={props.onCancel} />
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
        options={optionsOf(props.columns, funnelColumnLabel)}
      />
      <TextField
        hint={copy.funnel.reasonHint}
        label={copy.common.reason}
        maximumLength={textLimits[TextKind.LINE].maximumLength}
        name="reason"
      />
      <ProblemList problems={props.problems} />
    </DialogForm.Root>
  );
}

type MoveFormProps = {
  columns: ReadonlyArray<FunnelColumn>;
  isBusy: boolean;
  lots: ReadonlyArray<NamedLot>;
  onCancel: () => void;
  onSubmit: (event: FormSubmit) => Promise<void>;
  problems: ReadonlyArray<string>;
};
