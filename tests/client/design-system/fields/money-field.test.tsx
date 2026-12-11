import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';

test('masks an amount and names it in reais once', () => {
  render(
    <>
      <MoneyField defaultValue="1200000,5" label="Lance" name="bid" />
      <MoneyField label="Preço pedido (R$)" name="asked" />
    </>,
  );
  expect(screen.getByLabelText('Lance (R$)')).toHaveValue('1.200.000,5');
  expect(screen.getByLabelText('Lance (R$)')).toHaveAttribute('inputmode', 'decimal');
  expect(screen.getByLabelText('Preço pedido (R$)')).toBeInTheDocument();
  fireEvent.input(screen.getByLabelText('Lance (R$)'), { target: { value: ',' } });
  expect(screen.getByLabelText('Lance (R$)')).toHaveValue('0,');
});
