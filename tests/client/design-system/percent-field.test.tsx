import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { PercentField } from '#source/client/design-system/percent-field';

test('keeps a percentage from 0 to 100 with two decimals at most', () => {
  render(
    <>
      <PercentField label={copy.deal.typedShare} name="share" />
      <PercentField label={copy.verdict.targetReturn} name="target" value="12,345" />
    </>,
  );
  expect(screen.getByLabelText(copy.verdict.targetReturn)).toHaveValue('12,34');
  const field = screen.getByLabelText(copy.deal.typedShare);
  fireEvent.input(field, { target: { value: '150' } });
  expect(field).toHaveValue('100');
  fireEvent.input(field, { target: { value: '100,5' } });
  expect(field).toHaveValue('100');
  fireEvent.input(field, { target: { value: '100,' } });
  expect(field).toHaveValue('100,');
  fireEvent.input(field, { target: { value: '100,00' } });
  expect(field).toHaveValue('100,00');
  fireEvent.input(field, { target: { value: '99,99' } });
  expect(field).toHaveValue('99,99');
  fireEvent.input(field, { target: { value: '-5%' } });
  expect(field).toHaveValue('5');
});
