import type { ReactNode } from 'react';
import { DefinitionList, DefinitionLook } from '#source/client/design-system/list';
import { Emphasis } from '#source/client/design-system/tone';
import { Text, TextSize, TextWeight } from '#source/client/design-system/typography';

export function Glossary(props: GlossaryProps): ReactNode {
  return (
    <DefinitionList.Root look={DefinitionLook.DIVIDED}>
      {props.entries.map((entry) => (
        <DefinitionList.Item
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
        </DefinitionList.Item>
      ))}
    </DefinitionList.Root>
  );
}

type GlossaryEntry = { definition: string; term: string };

type GlossaryProps = { entries: ReadonlyArray<GlossaryEntry> };
