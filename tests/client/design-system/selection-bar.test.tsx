import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy, selectedLotsText } from '#source/client/copy.ts';
import { Button } from '#source/client/design-system/button.tsx';
import { SelectionBar } from '#source/client/design-system/selection-bar.tsx';
import { markupProblems } from '#tests/client/clean-markup.ts';

const CHOSEN_COUNT = 2;

test('says how many items are chosen and shows the actions for them', () => {
  render(
    <SelectionBar count={selectedLotsText(CHOSEN_COUNT)}>
      <Button>{copy.archive}</Button>
    </SelectionBar>,
  );
  expect(screen.getByText('2 lotes selecionados')).toHaveAttribute('aria-live', 'polite');
  expect(screen.getByRole('button', { name: 'Arquivar' })).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
