import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  Alignment,
  Direction,
  Justification,
  SmallScreenLayout,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { Reveal } from '#source/client/design-system/reveal';
import { Surface, SurfaceElement, SurfaceLook } from '#source/client/design-system/surface';
import { LiveMode, Text, TextSize, TextWeight } from '#source/client/design-system/typography';

export function SelectionBar(props: SelectionBarProps): ReactNode {
  const [shownCount, setShownCount] = useState(props.count);
  if (props.isShown && props.count !== shownCount) {
    setShownCount(props.count);
  }
  return (
    <Reveal isShown={props.isShown} isSticky>
      <Surface element={SurfaceElement.DIV} look={SurfaceLook.FLOATING}>
        <Stack
          align={Alignment.CENTER}
          direction={Direction.ROW}
          gap={Space.LARGE}
          isWrapped
          justify={Justification.BETWEEN}
        >
          <Text live={LiveMode.POLITE} size={TextSize.MEDIUM} weight={TextWeight.BOLD}>
            {props.isShown ? props.count : shownCount}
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
    </Reveal>
  );
}

type SelectionBarProps = {
  children: ReactNode;
  count: string;
  isShown: boolean;
};
