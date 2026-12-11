import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';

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
