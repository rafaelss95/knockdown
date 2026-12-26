import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { LinkField } from '#source/client/design-system/link-field';
import { fakeLabel } from '#tests/support/fake';

const LINK_LABEL = fakeLabel();

test('opens the url keyboard for a link', () => {
  render(<LinkField label={LINK_LABEL} maximumLength={60} name="address" />);
  expect(screen.getByLabelText(LINK_LABEL)).toHaveAttribute('type', 'url');
  expect(screen.getByLabelText(LINK_LABEL)).toHaveAttribute('inputmode', 'url');
});
