import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Accordion } from '#source/client/design-system/accordion';
import { markupProblems } from '#tests/client/clean-markup';

test('opens several sections of an accordion at once under their headings', async () => {
  render(
    <Accordion
      entries={[
        { content: <p>{copy.common.reason}</p>, label: copy.filter.title, value: 'first' },
        { content: <p>{copy.action.move}</p>, label: copy.address.city, value: 'second' },
      ]}
    />,
  );
  const first = screen.getByRole('button', { name: copy.filter.title });
  const second = screen.getByRole('button', { name: copy.address.city });
  expect(first.closest('h3')).not.toBeNull();
  fireEvent.click(first);
  fireEvent.click(second);
  await expect(screen.findByText(copy.common.reason)).resolves.toBeVisible();
  await expect(screen.findByText(copy.action.move)).resolves.toBeVisible();
  expect(first).toHaveAttribute('aria-expanded', 'true');
  expect(second).toHaveAttribute('aria-expanded', 'true');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
