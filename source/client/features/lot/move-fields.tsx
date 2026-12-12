import type { ReactNode } from 'react';
import type { PipelineColumn } from '#source/domain/pipeline';
import { copy, pipelineColumnLabel } from '#source/client/copy';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { pipelineColumns } from '#source/domain/pipeline';

const columnOptions = pipelineColumns.map((column) => ({
  label: pipelineColumnLabel(column),
  value: column,
}));

export function MoveFields(props: MoveFieldsProps): ReactNode {
  return (
    <>
      <SelectField
        defaultValue={props.current}
        label={copy.pipeline.stage}
        name="to"
        options={columnOptions}
      />
      <TextField label={copy.common.reason} name="reason" />
    </>
  );
}

type MoveFieldsProps = { readonly current: PipelineColumn };
