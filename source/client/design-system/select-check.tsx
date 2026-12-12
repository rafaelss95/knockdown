import type { ReactNode } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { CheckIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/check-square.css';
import '#source/client/design-system/checkbox-field.css';
import '#source/client/design-system/select-check.css';

export function SelectCheck(props: SelectCheckProps): ReactNode {
  return (
    <span className="select-check">
      <Checkbox.Root
        aria-label={props.label}
        checked={props.isChecked}
        className="check-square checkbox"
        onCheckedChange={(isChecked) => props.onChange(isChecked)}
      >
        <Checkbox.Indicator className="checkbox-mark">
          <CheckIcon />
        </Checkbox.Indicator>
      </Checkbox.Root>
    </span>
  );
}

type SelectCheckProps = {
  readonly isChecked: boolean;
  readonly label: string;
  readonly onChange: (isChecked: boolean) => void;
};
