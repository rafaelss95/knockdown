import type { ReactNode } from 'react';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { Field } from '@base-ui/react/field';
import type { InputFormat, LimitedFieldProps } from '#source/client/design-system/text-input';
import { keptText } from '#source/client/design-system/masks';
import { sameLabel, TextInput } from '#source/client/design-system/text-input';
import '#source/client/design-system/field.css';
import '#source/client/design-system/select.css';
import '#source/client/design-system/typography.css';

const MAXIMUM_SHOWN_COUNT = 6;
const LIST_OFFSET_IN_PIXELS = 4;
const suggestionFormat: InputFormat = {
  clean: keptText,
  inputMode: 'text',
  label: sameLabel,
  maximumLength: null,
  type: 'text',
};

export function SuggestionField(props: SuggestionFieldProps): ReactNode {
  const { suggestions, suggestionsLabel, ...field } = props;
  if (field.disabledReason != null || field.isExample === true) {
    return <TextInput field={field} format={suggestionFormat} />;
  }
  return (
    <Field.Root className="field" name={field.name}>
      <Field.Label className={field.isLabelHidden === true ? 'visually-hidden' : 'field-label'}>
        {field.label}
      </Field.Label>
      <Autocomplete.Root
        filter={isSuggested}
        items={suggestions}
        limit={MAXIMUM_SHOWN_COUNT}
        onValueChange={(next) => {
          props.onChange(keptText(next));
        }}
        openOnInputClick
        required={field.isRequired}
        value={props.value}
      >
        <Autocomplete.Input
          autoComplete={field.autoComplete ?? 'off'}
          className="field-control"
          placeholder={field.placeholder}
        />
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

type SuggestionChoice = {
  onChange: (value: string) => void;
  suggestions: readonly string[];
  suggestionsLabel: string;
  value: string;
};

type SuggestionFieldProps = LimitedFieldProps & SuggestionChoice;
