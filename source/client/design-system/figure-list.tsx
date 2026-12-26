import type { ReactNode } from 'react';
import type { Tone } from '#source/client/design-system/tone';
import { DefinitionList, DefinitionLook } from '#source/client/design-system/list';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography';

export function FigureList(props: FigureListProps): ReactNode {
  return (
    <DefinitionList.Root
      look={props.isAlignedWithCards === true ? DefinitionLook.CARD_COLUMNS : DefinitionLook.GRID}
    >
      {props.figures.map((figure) => (
        <DefinitionList.Item
          key={figure.label}
          term={
            <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
              {figure.label}
            </Text>
          }
        >
          <Text
            isNumeric
            size={TextSize.LARGE}
            tone={figure.tone ?? Emphasis.DEFAULT}
            weight={TextWeight.SEMIBOLD}
          >
            {figure.value}
          </Text>
        </DefinitionList.Item>
      ))}
    </DefinitionList.Root>
  );
}

type Figure = { label: string; tone?: Tone | undefined; value: string };

type FigureListProps = { figures: ReadonlyArray<Figure>; isAlignedWithCards?: boolean | undefined };
