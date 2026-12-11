import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { EmailField } from '#source/client/design-system/fields/email-field.tsx';

test('opens the email keyboard for an e-mail address', () => {
  render(<EmailField label="E-mail" name="email" />);
  expect(screen.getByLabelText('E-mail')).toHaveAttribute('type', 'email');
  expect(screen.getByLabelText('E-mail')).toHaveAttribute('inputmode', 'email');
});
