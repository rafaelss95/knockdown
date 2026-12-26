import type { ReactNode } from 'react';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { Field } from '@base-ui/react/field';
import { textFormat } from '#source/client/design-system/text-field';
import { TextInput } from '#source/client/design-system/text-input';
import '#source/client/design-system/field.css';
import '#source/client/design-system/select.css';

const MAXIMUM_SHOWN_COUNT = 6;
const LIST_OFFSET_IN_PIXELS = 4;

export function SuggestionField(props: SuggestionFieldProps): ReactNode {
  const { suggestions, suggestionsLabel, ...field } = props;
  if (field.disabledReason != null) {
    return <TextInput field={field} format={textFormat} />;
  }
  return (
    <Field.Root className="field" name={field.name}>
      <Field.Label className="field-label">{field.label}</Field.Label>
      <Autocomplete.Root
        filter={isSuggested}
        items={suggestions}
        limit={MAXIMUM_SHOWN_COUNT}
        onValueChange={(next) => {
          props.onChange(next);
        }}
        openOnInputClick
        value={props.value}
      >
        <Autocomplete.Input autoComplete="off" className="field-control" />
        <Autocomplete.Portal>
          <Autocomplete.Positioner className="select-positioner" sideOffset={LIST_OFFSET_IN_PIXELS}>
            <Autocomplete.Popup className="select-list">
              <Autocomplete.List aria-label={suggestionsLabel}>
                {(suggestion: string) => (
                  <Autocomplete.Item className="select-option" key={suggestion} value={suggestion}>
                    {suggestion}
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      {field.hint == null ? null : (
        <Field.Description className="field-hint">{field.hint}</Field.Description>
      )}
    </Field.Root>
  );
}

function isSuggested(suggestion: string, typed: string): boolean {
  const wanted = searchableText(typed);
  const text = searchableText(suggestion);
  return text !== wanted && text.includes(wanted);
}

function searchableText(text: string): string {
  return text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase().trim();
}

type SuggestionFieldProps = {
  disabledReason?: string | null | undefined;
  hint?: string | undefined;
  label: string;
  maximumLength: number;
  name: string;
  onChange: (value: string) => void;
  suggestions: ReadonlyArray<string>;
  suggestionsLabel: string;
  value: string;
};
