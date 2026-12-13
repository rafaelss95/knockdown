import type { ReactNode } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { useId, useState } from 'react';
import { CheckIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/check-square.css';
import '#source/client/design-system/checkbox-field.css';

export function CheckboxField(props: CheckboxFieldProps): ReactNode {
  const id = useId();
  const [isChosen, setIsChosen] = useState(props.isDefaultChecked ?? false);
  return (
    <div className="check-field">
      <Checkbox.Root
        checked={props.isChecked ?? isChosen}
        className="check-square checkbox"
        id={id}
        name={props.name}
        onCheckedChange={(isChecked) => {
          setIsChosen(isChecked);
          props.onChange?.(isChecked);
        }}
        value={props.value ?? 'true'}
      >
        <Checkbox.Indicator className="checkbox-mark">
          <CheckIcon />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <label className="check-label" htmlFor={id}>
        {props.label}
      </label>
    </div>
  );
}

type CheckboxFieldProps = {
  isChecked?: boolean | undefined;
  isDefaultChecked?: boolean | undefined;
  label: string;
  name?: string | undefined;
  onChange?: ((isChecked: boolean) => void) | undefined;
  value?: string | undefined;
};
