import type { ReactNode } from 'react';
import { Direction, Space, Stack } from '#source/client/design-system/layout.tsx';
import { LiveMode, Text, TextSize, TextWeight } from '#source/client/design-system/typography.tsx';

export function SelectionBar(props: SelectionBarProps): ReactNode {
  return (
    <div className="selection-bar">
      <Text live={LiveMode.POLITE} size={TextSize.MEDIUM} weight={TextWeight.BOLD}>
        {props.count}
      </Text>
      <Stack direction={Direction.ROW} gap={Space.SMALL} isWrapped>
        {props.children}
      </Stack>
    </div>
  );
}

type SelectionBarProps = {
  children: ReactNode;
  count: string;
};
