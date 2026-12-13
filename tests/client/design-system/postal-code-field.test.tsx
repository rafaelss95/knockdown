import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { PostalCodeField } from '#source/client/design-system/postal-code-field';
import { fakeLabel } from '#tests/support/fake';

const POSTAL_CODE_LABEL = fakeLabel();

test('shapes the postal code as it is typed and stops at eight digits', () => {
  render(<PostalCodeField defaultValue="49000123" label={POSTAL_CODE_LABEL} name="postalCode" />);
  const postalCode = screen.getByLabelText(POSTAL_CODE_LABEL);
  expect(postalCode).toHaveAttribute('inputmode', 'numeric');
  expect(postalCode).toHaveValue('49000-123');
  fireEvent.input(postalCode, { target: { value: '4900' } });
  expect(postalCode).toHaveValue('4900');
  fireEvent.input(postalCode, { target: { value: '49000-1234567' } });
  expect(postalCode).toHaveValue('49000-123');
});
