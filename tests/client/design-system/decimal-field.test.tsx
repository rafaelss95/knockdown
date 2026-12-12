import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { DecimalField } from '#source/client/design-system/decimal-field';
import { fakeLabel } from '#tests/support/fake';

const AREA_LABEL = fakeLabel();
const FRACTION_LABEL = fakeLabel();

test('keeps digits, groups thousands and stops at two decimals', () => {
  render(
    <>
      <DecimalField label={AREA_LABEL} name="area" />
      <DecimalField label={FRACTION_LABEL} name="fraction" value="0012,345" />
    </>,
  );
  expect(screen.getByLabelText(FRACTION_LABEL)).toHaveValue('12,34');
  fireEvent.input(screen.getByLabelText(AREA_LABEL), { target: { value: 'R$ 1.0.9.0,,5,0m²' } });
  expect(screen.getByLabelText(AREA_LABEL)).toHaveValue('1.090,50');
  fireEvent.input(screen.getByLabelText(AREA_LABEL), { target: { value: '000' } });
  expect(screen.getByLabelText(AREA_LABEL)).toHaveValue('0');
  fireEvent.input(screen.getByLabelText(AREA_LABEL), { target: { value: ',5' } });
  expect(screen.getByLabelText(AREA_LABEL)).toHaveValue('0,5');
});
