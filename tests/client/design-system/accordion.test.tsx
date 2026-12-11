import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy.ts';
import { Accordion } from '#source/client/design-system/accordion.tsx';
import { markupProblems } from '#tests/client/clean-markup.ts';

test('opens several sections of an accordion at once under their headings', async () => {
  render(
    <Accordion
      entries={[
        { content: <p>{copy.reason}</p>, label: copy.filters, value: 'first' },
        { content: <p>{copy.move}</p>, label: copy.city, value: 'second' },
      ]}
    />,
  );
  const first = screen.getByRole('button', { name: copy.filters });
  const second = screen.getByRole('button', { name: copy.city });
  expect(first.closest('h3')).not.toBeNull();
  fireEvent.click(first);
  fireEvent.click(second);
  await expect(screen.findByText(copy.reason)).resolves.toBeVisible();
  await expect(screen.findByText(copy.move)).resolves.toBeVisible();
  expect(first).toHaveAttribute('aria-expanded', 'true');
  expect(second).toHaveAttribute('aria-expanded', 'true');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
