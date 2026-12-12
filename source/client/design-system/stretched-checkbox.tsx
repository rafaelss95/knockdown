import type { ReactNode } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { CheckIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/check-square.css';
import '#source/client/design-system/checkbox-field.css';
import '#source/client/design-system/stretched-checkbox.css';

export enum StretchedCheckboxLook {
  CARD = 'card',
  ROW = 'row',
}

export function StretchedCheckbox(props: StretchedCheckboxProps): ReactNode {
  return (
    <Checkbox.Root
      aria-label={props.label}
      checked={props.isChecked}
      className="stretched-checkbox"
      data-look={props.look}
      onCheckedChange={(isChecked) => {
        props.onChange(isChecked);
      }}
    >
      <span className="check-square stretched-checkbox-box">
        <Checkbox.Indicator className="checkbox-mark">
          <CheckIcon />
        </Checkbox.Indicator>
      </span>
    </Checkbox.Root>
  );
}

export type StretchedCheckboxChoice = {
  isChecked: boolean;
  label: string;
  onChange: (isChecked: boolean) => void;
};

type StretchedCheckboxProps = {
  isChecked: boolean;
  label: string;
  look: StretchedCheckboxLook;
  onChange: (isChecked: boolean) => void;
};
