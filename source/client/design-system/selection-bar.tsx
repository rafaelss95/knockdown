import type { ReactNode } from 'react';
import { useState } from 'react';
import { CheckboxField } from '#source/client/design-system/checkbox-field';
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
  const { allChoice } = props;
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
          <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
            {allChoice == null ? null : (
              <CheckboxField
                isChecked={allChoice.isChecked}
                label={allChoice.label}
                onChange={(isChecked) => allChoice.onChange(isChecked)}
              />
            )}
            <Text live={LiveMode.POLITE} size={TextSize.MEDIUM} weight={TextWeight.BOLD}>
              {props.isShown ? props.count : shownCount}
            </Text>
          </Stack>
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

type AllChoice = {
  readonly isChecked: boolean;
  readonly label: string;
  readonly onChange: (isChecked: boolean) => void;
};

type SelectionBarProps = {
  readonly allChoice?: AllChoice | null | undefined;
  readonly children: ReactNode;
  readonly count: string;
  readonly isShown: boolean;
};
