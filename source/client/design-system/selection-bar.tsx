import type { ReactNode } from 'react';
import {
  Alignment,
  Direction,
  Justification,
  SmallScreenLayout,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { Surface, SurfaceElement, SurfaceLook } from '#source/client/design-system/surface';
import { LiveMode, Text, TextSize, TextWeight } from '#source/client/design-system/typography';

export function SelectionBar(props: SelectionBarProps): ReactNode {
  return (
    <Surface element={SurfaceElement.DIV} isSticky look={SurfaceLook.FLOATING}>
      <Stack
        align={Alignment.CENTER}
        direction={Direction.ROW}
        gap={Space.LARGE}
        isWrapped
        justify={Justification.BETWEEN}
      >
        <Text live={LiveMode.POLITE} size={TextSize.MEDIUM} weight={TextWeight.BOLD}>
          {props.count}
        </Text>
        <Stack
          direction={Direction.ROW}
          gap={Space.SMALL}
          isWrapped
          smallScreenLayout={SmallScreenLayout.FILL}
        >
          {props.children}
        </Stack>
      </Stack>
    </Surface>
  );
}

type SelectionBarProps = {
  children: ReactNode;
  count: string;
};
