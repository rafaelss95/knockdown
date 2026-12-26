import type { ReactNode } from 'react';
import { Group, GroupLook } from '#source/client/design-system/form';
import { ToggleButton, ToggleLook } from '#source/client/design-system/toggle-button';
import '#source/client/design-system/segmented-control.css';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize } from '#source/client/design-system/typography';

export function SegmentedControl<T extends string>(props: SegmentedControlProps<T>): ReactNode {
  return (
    <Group label={props.label} look={GroupLook.CHOICES}>
      <Text isLabel size={TextSize.CAPTION} tone={Emphasis.SOFT}>
        {props.label}
      </Text>
      <div className="segmented">
        {props.options.map((option) => (
          <ToggleButton
            isPressed={props.value === option.value}
            key={option.value}
            look={ToggleLook.SEGMENT}
            onClick={() => {
              props.onChange(option.value);
            }}
          >
            {option.label}
          </ToggleButton>
        ))}
      </div>
    </Group>
  );
}

type SegmentOption<T extends string> = { label: string; value: T };

type SegmentedControlProps<T extends string> = {
  label: string;
  onChange: (value: T) => void;
  options: ReadonlyArray<SegmentOption<T>>;
  value: T;
};
