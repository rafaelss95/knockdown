import type { ReactNode } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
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
  const group = screen.queryByRole('group', { name: LABEL });
  return group == null
    ? []
    : within(group)
        .queryAllByRole('button')
        .map((button) => button.textContent);
}

test('shows the first suggestions, narrows them without case or accents, and fills the field', () => {
  const onChange = vi.fn<(value: string) => void>();
  const { container } = render(<NeighborhoodField onChange={onChange} />);
  expect(shownSuggestions()).toEqual(suggestions.slice(0, SHOWN_COUNT));
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(screen.getByLabelText('Bairro'), { target: { value: 'FAROL' } });
  expect(shownSuggestions()).toEqual(['Farolândia']);
  fireEvent.click(screen.getByRole('button', { name: 'Farolândia' }));
  expect(onChange).toHaveBeenLastCalledWith('Farolândia');
  expect(screen.getByLabelText('Bairro')).toHaveValue('Farolândia');
  expect(shownSuggestions()).toEqual([]);
  fireEvent.input(screen.getByLabelText('Bairro'), { target: { value: 'Bairro Novo' } });
  expect(shownSuggestions()).toEqual([]);
  const form = container.querySelector('form') ?? document.createElement('form');
  expect(new FormData(form).getAll('neighborhood')).toEqual(['Bairro Novo']);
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
