import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { FileField } from '#source/client/design-system/file-field';
import { containing } from '#tests/client/controls';
import { fakeLabel } from '#tests/support/fake';

const FILE_LABEL = fakeLabel();
const FILE_NAME = 'list.csv';

test('shows the chosen file name', () => {
  render(<FileField accept=".csv" label={FILE_LABEL} name="file" />);
  const input = screen.getByLabelText(containing(FILE_LABEL));
  const file = new File(['a;b'], FILE_NAME, { type: 'text/csv' });
  fireEvent.change(input, { target: { files: [file] } });
  expect(screen.getByText(FILE_NAME)).toBeVisible();
  fireEvent.change(input, { target: { files: [] } });
  expect(screen.getByText(FILE_LABEL)).toBeVisible();
});
