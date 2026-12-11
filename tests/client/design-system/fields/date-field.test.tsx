import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { DateField } from '#source/client/design-system/fields/date-field.tsx';

test('uses the date picker of the device', () => {
  render(<DateField defaultValue="2026-12-10" label="Data" name="date" />);
  expect(screen.getByLabelText('Data')).toHaveAttribute('type', 'date');
  expect(screen.getByLabelText('Data')).toHaveValue('2026-12-10');
});
