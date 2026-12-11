import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { TimeField } from '#source/client/design-system/fields/time-field.tsx';

test('uses the time picker of the device', () => {
  render(<TimeField defaultValue="16:00" label="Hora" name="time" />);
  expect(screen.getByLabelText('Hora')).toHaveAttribute('type', 'time');
  expect(screen.getByLabelText('Hora')).toHaveValue('16:00');
});
