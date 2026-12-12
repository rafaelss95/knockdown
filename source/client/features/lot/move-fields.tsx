import type { ReactNode } from 'react';
import type { FunnelColumn } from '#source/domain/funnel';
import { copy } from '#source/client/copy';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { funnelColumnLabel } from '#source/client/texts/group-labels';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { funnelColumns } from '#source/domain/funnel';

const columnOptions = funnelColumns.map((column) => ({
  label: funnelColumnLabel(column),
  value: column,
}));

export function MoveFields(props: MoveFieldsProps): ReactNode {
  return (
    <>
      <SelectField
        defaultValue={props.current}
        label={copy.funnel.stage}
        name="to"
        options={columnOptions}
      />
      <TextField
        label={copy.common.reason}
        maximumLength={textLimits[TextKind.LINE].maximumLength}
        name="reason"
      />
    </>
  );
}

type MoveFieldsProps = { current: FunnelColumn };
