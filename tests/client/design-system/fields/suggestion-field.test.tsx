import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { SuggestionField } from '#source/client/design-system/fields/suggestion-field.tsx';
import { markupProblems } from '#tests/client/clean-markup.ts';

const LABEL = 'Já usados no grupo:';
const SHOWN_COUNT = 6;
const suggestions = [
  'Aeroporto',
  'América',
  'Atalaia',
  'Centro',
  'Farolândia',
  'Grageru',
  'Jabotiana',
  'Luzia',
] as const;

function NeighborhoodField(props: NeighborhoodFieldProps): ReactNode {
  const [value, setValue] = useState('');
  return (
    <form>
      <SuggestionField
        hint="Comece a digitar"
        label="Bairro"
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
  const field = screen.getByRole('combobox', { name: 'Bairro' });
  expect(shownSuggestions()).toEqual([]);
  openSuggestions(field);
  expect(shownSuggestions()).toEqual(suggestions.slice(0, SHOWN_COUNT));
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(field, { target: { value: 'FAROL' } });
  openSuggestions(field);
  expect(shownSuggestions()).toEqual(['Farolândia']);
  fireEvent.click(screen.getByRole('option', { name: 'Farolândia' }));
  expect(onChange).toHaveBeenLastCalledWith('Farolândia');
  expect(field).toHaveValue('Farolândia');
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
  const field = screen.getByRole('combobox', { name: 'Bairro' });
  fireEvent.input(field, { target: { value: 'ata' } });
  openSuggestions(field);
  expect(shownSuggestions()).toEqual(['Atalaia']);
  fireEvent.keyDown(field, { key: 'ArrowDown' });
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(onChange).toHaveBeenLastCalledWith('Atalaia');
  expect(field).toHaveValue('Atalaia');
});

test('offers nothing on a locked field, on an example, or without suggestions', () => {
  const keep = vi.fn<(value: string) => void>();
  const { container } = render(
    <form>
      <SuggestionField
        disabledReason="Preenchido pelo CEP"
        label="Bairro do CEP"
        name="locked"
        onChange={keep}
        suggestions={suggestions}
        suggestionsLabel={LABEL}
        value="Centro"
      />
      <SuggestionField
        isExample
        label="Exemplo"
        name="example"
        onChange={keep}
        suggestions={suggestions}
        suggestionsLabel={LABEL}
        value=""
      />
      <SuggestionField
        label="Sem sugestões"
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

type NeighborhoodFieldProps = {
  onChange: (value: string) => void;
};
