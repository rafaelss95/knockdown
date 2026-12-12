import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Button, IconButton, IconButtonShape } from '#source/client/design-system/button';
import { CloseIcon } from '#source/client/design-system/icon';
import { screenCopy } from '#source/client/texts/screen-copy';

test('shows a button as busy while the work its click started is running', async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  render(<Button onClick={async () => promise}>{screenCopy.deal.join}</Button>);
  const button = screen.getByRole('button', { name: screenCopy.deal.join });
  expect(button).not.toHaveAttribute('aria-busy', 'true');
  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-busy', 'true');
  expect(button).toBeDisabled();
  resolve(true);
  await waitFor(() => {
    expect(button).toBeEnabled();
  });
  expect(button).toHaveAttribute('aria-busy', 'false');
});

test('leaves a button idle when its click does no waiting', () => {
  render(<Button onClick={() => true}>{screenCopy.deal.join}</Button>);
  const button = screen.getByRole('button', { name: screenCopy.deal.join });
  fireEvent.click(button);
  expect(button).toBeEnabled();
});

test('shows an icon button as busy while its click is running', async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  render(
    <IconButton
      icon={CloseIcon}
      label={copy.action.remove}
      onClick={async () => promise}
      shape={IconButtonShape.SQUARE}
    />,
  );
  const button = screen.getByRole('button', { name: copy.action.remove });
  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-busy', 'true');
  resolve(true);
  await waitFor(() => {
    expect(button).toBeEnabled();
  });
});
