import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { NumberField } from '#source/client/design-system/number-field';
import { fakeLabel } from '#tests/support/fake';

const FLOOR_LABEL = fakeLabel();
const FLOOR_DIGIT_COUNT = 2;

test('keeps only digits within the limit', () => {
  const changes = vi.fn<(value: string) => void>();
  render(
    <NumberField
      label={FLOOR_LABEL}
      maximumLength={FLOOR_DIGIT_COUNT}
      name="floor"
      onChange={changes}
    />,
  );
  const floor = screen.getByLabelText(FLOOR_LABEL);
  expect(floor).toHaveAttribute('inputmode', 'numeric');
  fireEvent.input(floor, { target: { value: '1a2b3' } });
  expect(floor).toHaveValue('12');
  expect(changes).toHaveBeenLastCalledWith('12');
});
