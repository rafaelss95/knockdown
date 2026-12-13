import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { LiveSearchField } from '#source/client/design-system/live-search-field';
import { fakeLabel } from '#tests/support/fake';

const FIELD_LENGTH = 60;
const SEARCH_LABEL = fakeLabel();
const SEARCH_TEXT = 'praça';

test('reports each search as it is typed with the label hidden', () => {
  const searched = vi.fn<(value: string) => void>();
  render(
    <LiveSearchField
      isLabelHidden
      label={SEARCH_LABEL}
      maximumLength={FIELD_LENGTH}
      onChange={searched}
    />,
  );
  const box = screen.getByRole('searchbox', { name: SEARCH_LABEL });
  expect(box).toHaveAttribute('inputmode', 'search');
  fireEvent.input(box, { target: { value: SEARCH_TEXT } });
  expect(searched).toHaveBeenLastCalledWith(SEARCH_TEXT);
});
