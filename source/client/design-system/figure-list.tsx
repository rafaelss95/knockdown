import type { ReactNode } from 'react';
import { Definition, DefinitionList, DefinitionLook } from '#source/client/design-system/list.tsx';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography.tsx';

export enum FigureTone {
  DANGER = 'danger',
  SUCCESS = 'success',
}

export function FigureList(props: FigureListProps): ReactNode {
  return (
    <DefinitionList look={DefinitionLook.GRID}>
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
  label: string;
  tone?: FigureTone | undefined;
  value: string;
};

type FigureListProps = {
  figures: readonly Figure[];
};
