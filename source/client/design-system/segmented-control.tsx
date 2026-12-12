import type { ReactNode } from 'react';
import { ToggleButton, ToggleLook } from '#source/client/design-system/button';
import { Group, GroupLook } from '#source/client/design-system/form';
import '#source/client/design-system/menu.css';
import '#source/client/design-system/segmented-control.css';

export function SegmentedControl<T extends string>(props: SegmentedControlProps<T>): ReactNode {
  return (
    <Group label={props.label} look={GroupLook.CHOICES}>
      <span className="menu-label">{props.label}</span>
      <div className="segmented">
        {props.options.map((option) => (
          <ToggleButton
            isPressed={props.value === option.value}
            key={option.value}
            look={ToggleLook.SEGMENT}
            onClick={() => props.onChange(option.value)}
          >
            {option.label}
          </ToggleButton>
        ))}
      </div>
    </Group>
  );
}

type SegmentedControlProps<T extends string> = {
  readonly label: string;
  readonly onChange: (value: T) => void;
  readonly options: readonly SegmentOption<T>[];
  readonly value: T;
};

type SegmentOption<T extends string> = { readonly label: string; readonly value: T };
