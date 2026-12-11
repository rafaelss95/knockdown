import type { ReactNode } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { useId } from 'react';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

export function CheckboxField(props: CheckboxFieldProps): ReactNode {
  const id = useId();
  return (
    <div className="check-field">
      <Checkbox.Root
        checked={props.isChecked}
        className="checkbox"
        defaultChecked={props.isDefaultChecked}
        id={id}
        name={props.name}
        onCheckedChange={props.onChange}
        value={props.value ?? 'true'}
      >
        <Checkbox.Indicator className="checkbox-mark">
          <Icon kind={IconKind.CHECK} />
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
