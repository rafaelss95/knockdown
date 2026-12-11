import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Button, IconButton, IconButtonShape } from '#source/client/design-system/button';
import { IconKind } from '#source/client/design-system/icon';

test('shows a button as busy while the work its click started is running', async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  render(<Button onClick={async () => promise}>{copy.join}</Button>);
  const button = screen.getByRole('button', { name: copy.join });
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
  render(<Button onClick={() => true}>{copy.join}</Button>);
  const button = screen.getByRole('button', { name: copy.join });
  fireEvent.click(button);
  expect(button).toBeEnabled();
});

test('shows an icon button as busy while its click is running', async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  render(
    <IconButton
      icon={IconKind.CLOSE}
      label={copy.remove}
      onClick={async () => promise}
      shape={IconButtonShape.SQUARE}
    />,
  );
  const button = screen.getByRole('button', { name: copy.remove });
  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-busy', 'true');
  resolve(true);
  await waitFor(() => {
    expect(button).toBeEnabled();
  });
});
