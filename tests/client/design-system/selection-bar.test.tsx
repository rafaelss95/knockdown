import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy, selectedLotsText } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { SmallScreenLayout } from '#source/client/design-system/layout';
import { SelectionBar } from '#source/client/design-system/selection-bar';
import { markupProblems } from '#tests/client/clean-markup';

const CHOSEN_COUNT = 2;

test('says how many items are chosen and shows the actions for them', () => {
  render(
    <SelectionBar count={selectedLotsText(CHOSEN_COUNT)}>
      <Button>{copy.archive}</Button>
    </SelectionBar>,
  );
  expect(screen.getByText(selectedLotsText(CHOSEN_COUNT))).toHaveAttribute('aria-live', 'polite');
  const archive = screen.getByRole('button', { name: copy.archive });
  expect(archive).toBeVisible();
  expect(archive.parentElement).toHaveAttribute('data-small-screen', SmallScreenLayout.FILL);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
