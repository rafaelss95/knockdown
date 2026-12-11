import type { ReactNode } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { CheckIcon } from '#source/client/design-system/icon';

export enum CoverCheckLook {
  CARD = 'card',
  ROW = 'row',
}

export function CoverCheck(props: CoverCheckProps): ReactNode {
  return (
    <Checkbox.Root
      aria-label={props.label}
      checked={props.isChecked}
      className="cover-check"
      data-look={props.look}
      onCheckedChange={(isChecked) => props.onChange(isChecked)}
    >
      <span className="cover-check-box">
        <Checkbox.Indicator className="checkbox-mark">
          <CheckIcon />
        </Checkbox.Indicator>
      </span>
    </Checkbox.Root>
  );
}

export type CoverCheckChoice = {
  isChecked: boolean;
  label: string;
  onChange: (isChecked: boolean) => void;
};

type CoverCheckProps = {
  isChecked: boolean;
  label: string;
  look: CoverCheckLook;
  onChange: (isChecked: boolean) => void;
};
