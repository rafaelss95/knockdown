import type { ReactNode } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { useId } from 'react';
import { CheckIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/check-square.css';
import '#source/client/design-system/checkbox-field.css';

export function CheckboxField(props: CheckboxFieldProps): ReactNode {
  const id = useId();
  return (
    <div className="check-field">
      <Checkbox.Root
        checked={props.isChecked}
        className="check-square checkbox"
        defaultChecked={props.isDefaultChecked}
        id={id}
        name={props.name}
        onCheckedChange={props.onChange}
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
