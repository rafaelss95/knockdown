import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { FileField } from '#source/client/design-system/fields/file-field.tsx';

test('shows the chosen file name and reports the file', () => {
  const chosen = vi.fn<(file: File | null) => void>();
  render(
    <FileField accept=".csv" hint="Lista da CAIXA" label="Arquivo" name="file" onChange={chosen} />,
  );
  const input = screen.getByLabelText(/Arquivo/u);
  const file = new File(['a;b'], 'lista.csv', { type: 'text/csv' });
  fireEvent.change(input, { target: { files: [file] } });
  expect(screen.getByText('lista.csv')).toBeVisible();
  expect(chosen).toHaveBeenLastCalledWith(file);
  fireEvent.change(input, { target: { files: [] } });
  expect(screen.getByText('Arquivo')).toBeVisible();
  expect(chosen).toHaveBeenLastCalledWith(null);
});
