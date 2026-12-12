import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { SuggestionField } from '#source/client/design-system/suggestion-field';
import { markupProblems } from '#tests/client/clean-markup';
import { fakeLabel } from '#tests/support/fake';

const FIELD_LENGTH = 60;
const LOCK_REASON = fakeLabel();
const FIELD_HINT = fakeLabel();
const EMPTY_HINT = fakeLabel();
const NEIGHBORHOOD_LABEL = fakeLabel();
const LABEL = fakeLabel();
const SHOWN_COUNT = 6;
const suggestions = [
  'Aeroporto',
  'América',
  'Aurora',
  'Centro',
  'Fênix',
  'Girassol',
  'Jasmim',
  'Lírio',
] as const;

function NeighborhoodField(props: NeighborhoodFieldProps): ReactNode {
  const [value, setValue] = useState('');
  return (
    <form>
      <SuggestionField
        hint={FIELD_HINT}
        label={NEIGHBORHOOD_LABEL}
        maximumLength={FIELD_LENGTH}
        name="neighborhood"
        onChange={(next) => {
          setValue(next);
          props.onChange(next);
        }}
        suggestions={suggestions}
        suggestionsLabel={LABEL}
        value={value}
      />
    </form>
  );
}

function shownSuggestions(): readonly string[] {
  const list = screen.queryByRole('listbox', { name: LABEL });
  return list == null
    ? []
    : within(list)
        .queryAllByRole('option')
        .map((option) => option.textContent);
}

function openSuggestions(field: HTMLElement): void {
  fireEvent.keyDown(field, { key: 'ArrowDown' });
}

test('lists the first suggestions, narrows them without case or accents, and fills the field', async () => {
  const onChange = vi.fn<(value: string) => void>();
  const { container } = render(<NeighborhoodField onChange={onChange} />);
  const field = screen.getByRole('combobox', { name: NEIGHBORHOOD_LABEL });
  expect(shownSuggestions()).toEqual([]);
  openSuggestions(field);
  expect(shownSuggestions()).toEqual(suggestions.slice(0, SHOWN_COUNT));
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(field, { target: { value: 'FENI' } });
  openSuggestions(field);
  expect(shownSuggestions()).toEqual(['Fênix']);
  fireEvent.click(screen.getByRole('option', { name: 'Fênix' }));
  expect(onChange).toHaveBeenLastCalledWith('Fênix');
  expect(field).toHaveValue('Fênix');
  await waitFor(() => {
    expect(shownSuggestions()).toEqual([]);
  });
  fireEvent.input(field, { target: { value: 'Bairro Novo' } });
  openSuggestions(field);
  expect(shownSuggestions()).toEqual([]);
  const form = container.querySelector('form') ?? document.createElement('form');
  expect(new FormData(form).getAll('neighborhood')).toEqual(['Bairro Novo']);
});

test('chooses a suggestion with the arrow keys and Enter', () => {
  const onChange = vi.fn<(value: string) => void>();
  render(<NeighborhoodField onChange={onChange} />);
  const field = screen.getByRole('combobox', { name: NEIGHBORHOOD_LABEL });
  fireEvent.input(field, { target: { value: 'aur' } });
  openSuggestions(field);
  expect(shownSuggestions()).toEqual(['Aurora']);
  fireEvent.keyDown(field, { key: 'ArrowDown' });
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(onChange).toHaveBeenLastCalledWith('Aurora');
  expect(field).toHaveValue('Aurora');
});

test('offers nothing on a locked field, on an example, or without suggestions', () => {
  const keep = vi.fn<(value: string) => void>();
  const { container } = render(
    <form>
      <SuggestionField
        disabledReason={LOCK_REASON}
        label="Bairro do CEP"
        maximumLength={FIELD_LENGTH}
        name="locked"
        onChange={keep}
        suggestions={suggestions}
        suggestionsLabel={LABEL}
        value="Centro"
      />
      <SuggestionField
        isExample
        label="Exemplo"
        maximumLength={FIELD_LENGTH}
        name="example"
        onChange={keep}
        suggestions={suggestions}
        suggestionsLabel={LABEL}
        value=""
      />
      <SuggestionField
        label={EMPTY_HINT}
        maximumLength={FIELD_LENGTH}
        name="empty"
        onChange={keep}
        suggestions={[]}
        suggestionsLabel={LABEL}
        value=""
      />
    </form>,
  );
  expect(screen.getByLabelText('Bairro do CEP')).toBeDisabled();
  expect(screen.getByLabelText('Exemplo')).toBeDisabled();
  expect(shownSuggestions()).toEqual([]);
  const form = container.querySelector('form') ?? document.createElement('form');
  expect(new FormData(form).get('locked')).toBe('Centro');
});

type NeighborhoodFieldProps = { onChange: (value: string) => void };
