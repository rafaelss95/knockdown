import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { LinkField } from '#source/client/design-system/fields/link-field.tsx';

test('opens the url keyboard for a link', () => {
  render(<LinkField label="Link" name="link" />);
  expect(screen.getByLabelText('Link')).toHaveAttribute('type', 'url');
  expect(screen.getByLabelText('Link')).toHaveAttribute('inputmode', 'url');
});
