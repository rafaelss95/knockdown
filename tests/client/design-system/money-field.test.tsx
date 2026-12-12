import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { MoneyField } from '#source/client/design-system/money-field';
import { fakeLabel } from '#tests/support/fake';

const BID_LABEL = fakeLabel();
const ASKED_LABEL = `${fakeLabel()} (R$)`;

test('masks an amount and names it in reais once', () => {
  render(
    <>
      <MoneyField defaultValue="1200000,5" label={BID_LABEL} name="bid" />
      <MoneyField label={ASKED_LABEL} name="asked" />
    </>,
  );
  expect(screen.getByLabelText(`${BID_LABEL} (R$)`)).toHaveValue('1.200.000,5');
  expect(screen.getByLabelText(`${BID_LABEL} (R$)`)).toHaveAttribute('inputmode', 'decimal');
  expect(screen.getByLabelText(ASKED_LABEL)).toBeInTheDocument();
  fireEvent.input(screen.getByLabelText(`${BID_LABEL} (R$)`), { target: { value: ',' } });
  expect(screen.getByLabelText(`${BID_LABEL} (R$)`)).toHaveValue('0,');
});
