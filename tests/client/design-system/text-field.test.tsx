import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { TextField } from '#source/client/design-system/text-field';
import { markupProblems } from '#tests/client/clean-markup';

test('takes plain text', () => {
  render(<TextField label="Nome" name="name" />);
  expect(screen.getByLabelText('Nome')).toHaveAttribute('type', 'text');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('locks a field with its reason and still sends its value', () => {
  const { container } = render(
    <form>
      <TextField
        disabledReason="Preenchido pelo CEP"
        hint="Rua e número"
        label="Logradouro"
        name="address"
        value="Rua Nova"
      />
      <TextField disabledReason="Preenchido pelo CEP" label="Bairro" name="neighborhood" />
      <TextField
        defaultValue="Cidade Exemplo"
        disabledReason="Preenchido pelo CEP"
        label="Cidade"
        name="city"
      />
      <TextField isExample label="Exemplo" name="example" />
    </form>,
  );
  expect(screen.getByLabelText('Logradouro')).toBeDisabled();
  expect(screen.getByLabelText('Logradouro')).toHaveAccessibleDescription('Preenchido pelo CEP');
  expect(screen.queryByText('Rua e número')).toBeNull();
  expect(screen.getByLabelText('Exemplo')).toBeDisabled();
  const form = container.querySelector('form') ?? document.createElement('form');
  const sent = new FormData(form);
  expect(sent.get('address')).toBe('Rua Nova');
  expect(sent.get('neighborhood')).toBe('');
  expect(sent.get('city')).toBe('Cidade Exemplo');
});
