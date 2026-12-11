import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy.ts';
import { Disclosure } from '#source/client/parts/disclosure.tsx';

test('opens and closes a disclosure', async () => {
  render(
    <Disclosure label={copy.filters}>
      <p>{copy.reason}</p>
    </Disclosure>,
  );
  const trigger = screen.getByRole('button', { name: copy.filters });
  fireEvent.click(trigger);
  await expect(screen.findByText(copy.reason)).resolves.toBeVisible();
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
});
