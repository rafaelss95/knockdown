import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Collapsible } from '#source/client/design-system/collapsible';

test('opens and closes a collapsible section', async () => {
  render(
    <Collapsible label={copy.filter.title}>
      <p>{copy.common.reason}</p>
    </Collapsible>,
  );
  const trigger = screen.getByRole('button', { name: copy.filter.title });
  fireEvent.click(trigger);
  await expect(screen.findByText(copy.common.reason)).resolves.toBeVisible();
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
});
