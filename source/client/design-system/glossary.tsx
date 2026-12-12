import type { ReactNode } from 'react';
import { Definition, DefinitionList, DefinitionLook } from '#source/client/design-system/list';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography';

export function Glossary(props: GlossaryProps): ReactNode {
  return (
    <DefinitionList look={DefinitionLook.DIVIDED}>
      {props.entries.map((entry) => (
        <Definition
          key={entry.term}
          term={
            <Text size={TextSize.LARGE} weight={TextWeight.SEMIBOLD}>
              {entry.term}
            </Text>
          }
        >
          <Text size={TextSize.MEDIUM} tone={Emphasis.SOFT}>
            {entry.definition}
          </Text>
        </Definition>
      ))}
    </DefinitionList>
  );
}

type GlossaryProps = { entries: readonly GlossaryEntry[] };

type GlossaryEntry = { definition: string; term: string };
