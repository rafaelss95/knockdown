import type { ReactNode } from 'react';
import { Box, BoxLook } from '#source/client/design-system/box';
import { Direction, Space, Stack } from '#source/client/design-system/layout';
import { LiveMode, Text, TextSize, TextWeight } from '#source/client/design-system/typography';

export function SelectionBar(props: SelectionBarProps): ReactNode {
  return (
    <Box look={BoxLook.TOOLBAR}>
      <Text live={LiveMode.POLITE} size={TextSize.MEDIUM} weight={TextWeight.BOLD}>
        {props.count}
      </Text>
      <Stack direction={Direction.ROW} gap={Space.SMALL} isWrapped>
        {props.children}
      </Stack>
    </Box>
  );
}

type SelectionBarProps = {
  children: ReactNode;
  count: string;
};
