import { render, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy, selectedLotsText } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { SmallScreenLayout } from '#source/client/design-system/layout';
import { SelectionBar } from '#source/client/design-system/selection-bar';
import { markupProblems } from '#tests/client/clean-markup';

const CHOSEN_COUNT = 2;

test('says how many items are chosen and shows the actions for them', () => {
  const bar = (isShown: boolean) => (
    <SelectionBar count={selectedLotsText(CHOSEN_COUNT)} isShown={isShown}>
      <Button>{copy.action.archive}</Button>
    </SelectionBar>
  );
  const { rerender } = render(bar(false));
  rerender(bar(true));
  expect(screen.getByText(selectedLotsText(CHOSEN_COUNT))).toHaveAttribute('aria-live', 'polite');
  const archive = screen.getByRole('button', { name: copy.action.archive });
  expect(archive).toBeVisible();
  expect(archive.parentElement).toHaveAttribute('data-small-screen', SmallScreenLayout.FILL);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('slides in when something is chosen and out when the choice is cleared', async () => {
  const bar = (isShown: boolean) => (
    <SelectionBar count={selectedLotsText(CHOSEN_COUNT)} isShown={isShown}>
      <Button>{copy.action.archive}</Button>
    </SelectionBar>
  );
  const { container, rerender } = render(bar(false));
  expect(screen.queryByText(selectedLotsText(CHOSEN_COUNT))).not.toBeInTheDocument();
  rerender(bar(true));
  expect(screen.getByText(selectedLotsText(CHOSEN_COUNT))).toBeVisible();
  expect(container.firstElementChild).toHaveAttribute('data-sticky', 'true');
  rerender(bar(false));
  await waitFor(() => {
    expect(screen.queryByText(selectedLotsText(CHOSEN_COUNT))).not.toBeInTheDocument();
  });
});
