import type { ReactNode } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';

export function SelectCheck(props: SelectCheckProps): ReactNode {
  return (
    <span className="select-check">
      <Checkbox.Root
        aria-label={props.label}
        checked={props.isChecked}
        className="checkbox"
        onCheckedChange={(isChecked) => props.onChange(isChecked)}
      >
        <Checkbox.Indicator className="checkbox-mark">
          <Icon kind={IconKind.CHECK} />
        </Checkbox.Indicator>
      </Checkbox.Root>
    </span>
  );
}

type SelectCheckProps = {
  isChecked: boolean;
  label: string;
  onChange: (isChecked: boolean) => void;
};
