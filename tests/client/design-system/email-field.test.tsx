import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { EmailField } from '#source/client/design-system/email-field';
import { fakeLabel } from '#tests/support/fake';

const EMAIL_LABEL = fakeLabel();

test('opens the email keyboard for an e-mail address', () => {
  render(<EmailField label={EMAIL_LABEL} name="email" />);
  expect(screen.getByLabelText(EMAIL_LABEL)).toHaveAttribute('type', 'email');
  expect(screen.getByLabelText(EMAIL_LABEL)).toHaveAttribute('inputmode', 'email');
});
