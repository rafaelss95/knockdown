import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { NumberField } from '#source/client/design-system/fields/number-field.tsx';

const FLOOR_DIGIT_COUNT = 2;

test('keeps only digits within the limit', () => {
  const changes = vi.fn<(value: string) => void>();
  render(
    <NumberField label="Andar" maximumLength={FLOOR_DIGIT_COUNT} name="floor" onChange={changes} />,
  );
  const floor = screen.getByLabelText('Andar');
  expect(floor).toHaveAttribute('inputmode', 'numeric');
  fireEvent.input(floor, { target: { value: '1a2b3' } });
  expect(floor).toHaveValue('12');
  expect(changes).toHaveBeenLastCalledWith('12');
});
