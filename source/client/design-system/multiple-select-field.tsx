import type { ReactNode } from 'react';
import { useId } from 'react';
import type { SelectOption } from '#source/client/design-system/select';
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
      />
    </div>
  );
}

type MultipleSelectFieldProps = {
  readonly defaultValues: readonly string[];
  readonly label: string;
  readonly name: string;
  readonly onChange?: ((values: readonly string[]) => void) | undefined;
  readonly options: readonly SelectOption[];
  readonly summary: (values: readonly string[]) => string;
};
