import type { ReactNode } from 'react';
import { Definition, DefinitionList, DefinitionLook } from '#source/client/design-system/list';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography';

export enum FigureTone {
  DANGER = 'danger',
  SUCCESS = 'success',
}

export function FigureList(props: FigureListProps): ReactNode {
  return (
    <DefinitionList
      look={props.isAlignedWithCards === true ? DefinitionLook.CARD_COLUMNS : DefinitionLook.GRID}
    >
      {props.figures.map((figure) => (
        <Definition
          key={figure.label}
          term={
            <Text size={TextSize.TINY} tone={TextTone.SOFT}>
              {figure.label}
            </Text>
          }
        >
          <Text
            isNumeric
            size={TextSize.LARGE}
            tone={figureTextTone(figure.tone)}
            weight={TextWeight.SEMIBOLD}
          >
            {figure.value}
          </Text>
        </Definition>
      ))}
    </DefinitionList>
  );
}

function figureTextTone(tone: FigureTone | undefined): TextTone {
  switch (tone) {
    case FigureTone.DANGER:
      return TextTone.DANGER;
    case FigureTone.SUCCESS:
      return TextTone.SUCCESS;
    case undefined:
      return TextTone.DEFAULT;
  }
}

type Figure = {
  readonly label: string;
  readonly tone?: FigureTone | undefined;
  readonly value: string;
};

type FigureListProps = {
  readonly figures: readonly Figure[];
  readonly isAlignedWithCards?: boolean | undefined;
};
