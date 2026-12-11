import type { ReactNode } from 'react';
import { Box, BoxElement, BoxLook } from '#source/client/design-system/box.tsx';
import { ToggleButton, ToggleLook } from '#source/client/design-system/button.tsx';
import { Group, GroupLook } from '#source/client/design-system/form.tsx';

export function SegmentedControl<T extends string>(props: SegmentedControlProps<T>): ReactNode {
  return (
    <Group label={props.label} look={GroupLook.CHOICES}>
      <Box element={BoxElement.SPAN} look={BoxLook.MENU_LABEL}>
        {props.label}
      </Box>
      <Box look={BoxLook.SEGMENTED}>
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
      </Box>
    </Group>
  );
}

type SegmentedControlProps<T extends string> = {
  label: string;
  onChange: (value: T) => void;
  options: readonly SegmentOption<T>[];
  value: T;
};

type SegmentOption<T extends string> = {
  label: string;
  value: T;
};
