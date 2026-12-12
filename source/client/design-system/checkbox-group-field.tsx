import type { ReactNode } from 'react';
import type { SelectOption } from '#source/client/design-system/select';
import { CheckboxField } from '#source/client/design-system/checkbox-field';
import '#source/client/design-system/checkbox-group-field.css';
import '#source/client/design-system/field.css';

export function CheckboxGroupField(props: CheckboxGroupFieldProps): ReactNode {
  return (
    <fieldset className="field-group">
      <legend className="field-label">{props.label}</legend>
      <div className="check-list">
        {props.options.map((option) => (
          <CheckboxField
            isDefaultChecked={props.defaultValues?.includes(option.value)}
            key={option.value}
            label={option.label}
            name={props.name}
            value={option.value}
          />
        ))}
      </div>
    </fieldset>
  );
}

type CheckboxGroupFieldProps = {
  readonly defaultValues?: readonly string[] | undefined;
  readonly label: string;
  readonly name: string;
  readonly options: readonly SelectOption[];
};
