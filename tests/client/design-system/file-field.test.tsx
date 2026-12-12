import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { FileField } from '#source/client/design-system/file-field';
import { containing, fakeLabel } from '#tests/support/fake';

const FILE_LABEL = fakeLabel();
const FILE_HINT = fakeLabel();

test('shows the chosen file name and reports the file', () => {
  const chosen = vi.fn<(file: File | null) => void>();
  render(
    <FileField accept=".csv" hint={FILE_HINT} label={FILE_LABEL} name="file" onChange={chosen} />,
  );
  const input = screen.getByLabelText(containing(FILE_LABEL));
  const file = new File(['a;b'], 'lista.csv', { type: 'text/csv' });
  fireEvent.change(input, { target: { files: [file] } });
  expect(screen.getByText('lista.csv')).toBeVisible();
  expect(chosen).toHaveBeenLastCalledWith(file);
  fireEvent.change(input, { target: { files: [] } });
  expect(screen.getByText(FILE_LABEL)).toBeVisible();
  expect(chosen).toHaveBeenLastCalledWith(null);
});
