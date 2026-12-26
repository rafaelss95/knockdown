import { screen, within } from '@testing-library/react';

export function lotRows(): ReadonlyArray<HTMLElement> {
  const [, body] = screen.getAllByRole('rowgroup');
  return body == null ? [] : within(body).getAllByRole('row');
}
