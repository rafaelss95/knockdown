import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { SelectField } from '#source/client/design-system/select-field';

test('locks a select and shows its reason in place of the hint', () => {
  const { container } = render(
    <form>
      <SelectField
        disabledReason="Preenchido pelo CEP"
        hint="Estado do imóvel"
        label="Estado"
        name="state"
        options={[{ label: 'Tocantins', value: 'TO' }]}
        value="TO"
      />
      <SelectField isExample label="Cidade" options={[]} />
    </form>,
  );
  expect(screen.getByLabelText('Estado')).toHaveTextContent('Tocantins');
  expect(screen.getByText('Preenchido pelo CEP')).toHaveClass('field-hint');
  expect(screen.queryByText('Estado do imóvel')).toBeNull();
  expect(screen.getByText('Selecione')).toBeInTheDocument();
  const form = container.querySelector('form') ?? document.createElement('form');
  expect(new FormData(form).get('state')).toBe('TO');
});
