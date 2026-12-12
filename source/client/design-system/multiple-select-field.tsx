import type { ReactNode } from 'react';
import { useId } from 'react';
import type { MultipleChoiceProps } from '#source/client/design-system/select';
import { MultipleSelect } from '#source/client/design-system/select';
import '#source/client/design-system/field.css';

export function MultipleSelectField(props: MultipleSelectFieldProps): ReactNode {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <MultipleSelect
        defaultValues={props.defaultValues}
        id={id}
        name={props.name}
        onChange={props.onChange}
        options={props.options}
        summary={props.summary}
        values={props.values}
      />
    </div>
  );
}

type FieldLabelProps = { label: string };

type MultipleSelectFieldProps = MultipleChoiceProps & FieldLabelProps;
