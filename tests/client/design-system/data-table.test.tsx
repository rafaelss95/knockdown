import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy.ts';
import { DataTable } from '#source/client/design-system/data-table.tsx';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { phoneScreen } from '#tests/client/phone-screen.ts';

const SHORT_NAME_LENGTH = 4;
const TABLE_ROW_COUNT = 3;
const CARD_COUNT = 2;

test('shows records as a table or as cards and only as cards on a phone', () => {
  const columns = [
    { label: copy.city, value: (row: string) => row },
    { isNumber: true, label: copy.neighborhood, value: (row: string) => row.length },
  ];
  const view = render(
    <DataTable
      columns={columns}
      name="parts"
      rowKey={(row) => row}
      rowTone={(row) => (row.length > SHORT_NAME_LENGTH ? 'loss' : null)}
      rows={['Aracaju', 'Bom']}
    />,
  );
  expect(screen.getAllByRole('row')).toHaveLength(TABLE_ROW_COUNT);
  fireEvent.click(screen.getByRole('button', { name: copy.viewCards }));
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.getAllByRole('listitem')).toHaveLength(CARD_COUNT);
  view.unmount();
  phoneScreen();
  render(<DataTable columns={[]} name="empty" rowKey={(row: string) => row} rows={[]} />);
  render(<DataTable columns={columns} name="phone" rowKey={(row) => row} rows={['Aracaju']} />);
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.queryByRole('button', { name: copy.viewCards })).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
