import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { DateField } from '#source/client/parts/fields/date-field.tsx';
import { EmailField } from '#source/client/parts/fields/email-field.tsx';
import { FileField } from '#source/client/parts/fields/file-field.tsx';
import { LinkField } from '#source/client/parts/fields/link-field.tsx';
import { LiveSearchField } from '#source/client/parts/fields/live-search-field.tsx';
import { NumberField } from '#source/client/parts/fields/number-field.tsx';
import { PostalCodeField } from '#source/client/parts/fields/postal-code-field.tsx';
import { SelectField } from '#source/client/parts/fields/select-field.tsx';
import { TextField } from '#source/client/parts/fields/text-field.tsx';
import { TimeField } from '#source/client/parts/fields/time-field.tsx';
import { markupProblems } from '#tests/client/clean-markup.ts';

const FLOOR_DIGIT_COUNT = 2;

test('gives each field the input type and keyboard of its value', () => {
  render(
    <>
      <LinkField label="Link" name="link" />
      <EmailField label="E-mail" name="email" />
      <DateField label="Data" name="date" />
      <TimeField label="Hora" name="time" />
      <LiveSearchField isLabelHidden label="Buscar termo" />
      <NumberField label="Andar" maximumLength={FLOOR_DIGIT_COUNT} name="floor" />
      <PostalCodeField label="CEP" name="postalCode" />
      <TextField label="Nome" name="name" />
    </>,
  );
  expect(screen.getByLabelText('Link')).toHaveAttribute('type', 'url');
  expect(screen.getByLabelText('Link')).toHaveAttribute('inputmode', 'url');
  expect(screen.getByLabelText('E-mail')).toHaveAttribute('type', 'email');
  expect(screen.getByLabelText('E-mail')).toHaveAttribute('inputmode', 'email');
  expect(screen.getByLabelText('Data')).toHaveAttribute('type', 'date');
  expect(screen.getByLabelText('Hora')).toHaveAttribute('type', 'time');
  expect(screen.getByRole('searchbox', { name: 'Buscar termo' })).toBeInTheDocument();
  expect(screen.getByLabelText('Andar')).toHaveAttribute('inputmode', 'numeric');
  expect(screen.getByLabelText('CEP')).toHaveAttribute('inputmode', 'numeric');
  expect(screen.getByLabelText('Nome')).toHaveAttribute('type', 'text');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('keeps digits within the limit and shapes the CEP', () => {
  const changes = vi.fn<(value: string) => void>();
  render(
    <>
      <NumberField
        label="Andar"
        maximumLength={FLOOR_DIGIT_COUNT}
        name="floor"
        onChange={changes}
      />
      <PostalCodeField defaultValue="49000123" label="CEP" name="postalCode" />
    </>,
  );
  fireEvent.input(screen.getByLabelText('Andar'), { target: { value: '1a2b3' } });
  expect(screen.getByLabelText('Andar')).toHaveValue('12');
  expect(changes).toHaveBeenLastCalledWith('12');
  expect(screen.getByLabelText('CEP')).toHaveValue('49000-123');
  fireEvent.input(screen.getByLabelText('CEP'), { target: { value: '4900' } });
  expect(screen.getByLabelText('CEP')).toHaveValue('4900');
  fireEvent.input(screen.getByLabelText('CEP'), { target: { value: '49000-1234567' } });
  expect(screen.getByLabelText('CEP')).toHaveValue('49000-123');
});

test('locks a field with its reason and still sends its value', () => {
  const { container } = render(
    <form>
      <TextField
        disabledReason="Preenchido pelo CEP"
        label="Logradouro"
        name="address"
        value="Rua Nova"
      />
      <TextField disabledReason="Preenchido pelo CEP" label="Bairro" name="district" />
      <TextField isExample label="Exemplo" name="example" />
    </form>,
  );
  expect(screen.getByLabelText('Logradouro')).toBeDisabled();
  expect(screen.getByLabelText('Exemplo')).toBeDisabled();
  const form = container.querySelector('form') ?? document.createElement('form');
  const sent = new FormData(form);
  expect(sent.get('address')).toBe('Rua Nova');
  expect(sent.get('district')).toBe('');
});

test('shows the chosen file name and reports the file', () => {
  const chosen = vi.fn<(file: File | null) => void>();
  render(
    <FileField accept=".csv" hint="Lista da CAIXA" label="Arquivo" name="file" onChange={chosen} />,
  );
  const input = screen.getByLabelText(/Arquivo/u);
  const file = new File(['a;b'], 'lista.csv', { type: 'text/csv' });
  fireEvent.change(input, { target: { files: [file] } });
  expect(screen.getByText('lista.csv')).toBeVisible();
  expect(chosen).toHaveBeenLastCalledWith(file);
  fireEvent.change(input, { target: { files: [] } });
  expect(screen.getByText('Arquivo')).toBeVisible();
  expect(chosen).toHaveBeenLastCalledWith(null);
});

test('locks a select with its reason and shows its hint', () => {
  const { container } = render(
    <form>
      <SelectField
        disabledReason="Preenchido pelo CEP"
        hint="Estado do imóvel"
        label="Estado"
        name="state"
        options={[{ label: 'Sergipe', value: 'SE' }]}
        value="SE"
      />
      <SelectField isExample label="Cidade" options={[]} />
    </form>,
  );
  expect(screen.getByLabelText('Estado')).toHaveTextContent('Sergipe');
  expect(screen.getByText('Estado do imóvel')).toBeVisible();
  expect(screen.getByText('Selecione')).toBeInTheDocument();
  const form = container.querySelector('form') ?? document.createElement('form');
  expect(new FormData(form).get('state')).toBe('SE');
});
