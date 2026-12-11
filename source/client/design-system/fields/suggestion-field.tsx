import type { ReactNode } from 'react';
import { useId } from 'react';
import type { FieldProps, InputFormat } from '#source/client/design-system/fields/text-input.tsx';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { keptText } from '#source/client/design-system/fields/masks.ts';
import { sameLabel, TextInput } from '#source/client/design-system/fields/text-input.tsx';
import { Direction, Space, Stack } from '#source/client/design-system/layout.tsx';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography.tsx';

const MAXIMUM_SHOWN_COUNT = 6;
const suggestionFormat: InputFormat = {
  clean: keptText,
  inputMode: 'text',
  label: sameLabel,
  type: 'text',
};

export function SuggestionField(props: SuggestionFieldProps): ReactNode {
  const { suggestions, suggestionsLabel, ...field } = props;
  const labelId = useId();
  const isLocked = field.disabledReason != null || field.isExample === true;
  const shown = isLocked ? [] : matchingSuggestions(suggestions, props.value);
  return (
    <Stack gap={Space.XSMALL}>
      <TextInput field={field} format={suggestionFormat} />
      {shown.length === 0 ? null : (
        <Stack direction={Direction.ROW} gap={Space.SMALL} isGroup isWrapped labelledBy={labelId}>
          <Text id={labelId} size={TextSize.CAPTION} tone={TextTone.FAINT}>
            {suggestionsLabel}
          </Text>
          {shown.map((suggestion) => (
            <Button
              key={suggestion}
              onClick={() => props.onChange(suggestion)}
              size={ButtonSize.COMPACT}
              tone={ButtonTone.SECONDARY}
            >
              {suggestion}
            </Button>
          ))}
        </Stack>
      )}
    </Stack>
  );
}

function matchingSuggestions(suggestions: readonly string[], typed: string): readonly string[] {
  const wanted = searchableText(typed);
  const matches: string[] = [];
  for (const suggestion of suggestions) {
    const text = searchableText(suggestion);
    if (text === wanted || !text.includes(wanted)) {
      continue;
    }
    matches.push(suggestion);
    if (matches.length === MAXIMUM_SHOWN_COUNT) {
      break;
    }
  }
  return matches;
}

function searchableText(text: string): string {
  return text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase().trim();
}

type SuggestionChoice = {
  onChange: (value: string) => void;
  suggestions: readonly string[];
  suggestionsLabel: string;
  value: string;
};

type SuggestionFieldProps = FieldProps & SuggestionChoice;
