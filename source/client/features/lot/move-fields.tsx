import type { ReactNode } from 'react';
import type { FunnelColumn } from '#source/domain/funnel';
import { copy } from '#source/client/copy';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { columnOptions } from '#source/client/features/common/select-options';
import { textLimits, TextKind } from '#source/domain/field-limits';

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
