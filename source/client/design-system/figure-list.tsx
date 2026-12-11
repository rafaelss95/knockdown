import type { ReactNode } from 'react';
import { Definition, DefinitionList } from '#source/client/design-system/list.tsx';
import { Text, TextSize, TextTone, TextWeight } from '#source/client/design-system/typography.tsx';

export function FigureList(props: FigureListProps): ReactNode {
  return (
    <DefinitionList isGrid>
      {props.figures.map((figure) => (
        <Definition
          key={figure.label}
          term={
            <Text size={TextSize.TINY} tone={TextTone.SOFT}>
              {figure.label}
            </Text>
          }
        >
          <Text isNumeric size={TextSize.LARGE} weight={TextWeight.SEMIBOLD}>
            {figure.value}
          </Text>
        </Definition>
      ))}
    </DefinitionList>
  );
}

type Figure = {
  label: string;
  value: string;
};

type FigureListProps = {
  figures: readonly Figure[];
};
