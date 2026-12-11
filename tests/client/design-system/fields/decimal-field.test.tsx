import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { DecimalField } from '#source/client/design-system/fields/decimal-field.tsx';

test('keeps digits, groups thousands and stops at two decimals', () => {
  render(
    <>
      <DecimalField label="Área" name="area" />
      <DecimalField label="Fração" name="fraction" value="0012,345" />
    </>,
  );
  expect(screen.getByLabelText('Fração')).toHaveValue('12,34');
  fireEvent.input(screen.getByLabelText('Área'), { target: { value: 'R$ 1.0.9.0,,5,0m²' } });
  expect(screen.getByLabelText('Área')).toHaveValue('1.090,50');
  fireEvent.input(screen.getByLabelText('Área'), { target: { value: '000' } });
  expect(screen.getByLabelText('Área')).toHaveValue('0');
  fireEvent.input(screen.getByLabelText('Área'), { target: { value: ',5' } });
  expect(screen.getByLabelText('Área')).toHaveValue('0,5');
});
