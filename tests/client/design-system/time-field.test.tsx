import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { TimeField } from '#source/client/design-system/time-field';
import { fakeLabel } from '#tests/support/fake';

const TIME_LABEL = fakeLabel();

test('uses the time picker of the device', () => {
  render(<TimeField defaultValue="16:00" label={TIME_LABEL} name="time" />);
  expect(screen.getByLabelText(TIME_LABEL)).toHaveAttribute('type', 'time');
  expect(screen.getByLabelText(TIME_LABEL)).toHaveValue('16:00');
});
