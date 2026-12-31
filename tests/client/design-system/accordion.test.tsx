import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { Accordion } from '#source/client/design-system/accordion';
import { screenCopy } from '#source/client/texts/screen-copy';
import { markupProblems } from '#tests/client/clean-markup';
import { roleAround } from '#tests/client/parts';

test('opens several sections of an accordion at once under their headings', async () => {
  render(
    <Accordion
      entries={[
        { content: <p>{copy.common.reason}</p>, label: screenCopy.filter.title, value: 'first' },
        { content: <p>{copy.action.move}</p>, label: screenCopy.address.city, value: 'second' },
      ]}
    />,
  );
  const first = screen.getByRole('button', { name: screenCopy.filter.title });
  const second = screen.getByRole('button', { name: screenCopy.address.city });
  expect(roleAround(first, 'heading')).toHaveTextContent(screenCopy.filter.title);
  fireEvent.click(first);
  fireEvent.click(second);
  await expect(screen.findByText(copy.common.reason)).resolves.toBeVisible();
  await expect(screen.findByText(copy.action.move)).resolves.toBeVisible();
  expect(first).toHaveAttribute('aria-expanded', 'true');
  expect(second).toHaveAttribute('aria-expanded', 'true');
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});
