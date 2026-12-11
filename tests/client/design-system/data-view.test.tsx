import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { DataView } from '#source/client/design-system/data-view';
import { markupProblems } from '#tests/client/clean-markup';
import { smallScreen } from '#tests/client/small-screen';

const SHORT_NAME_LENGTH = 4;
const TABLE_ROW_COUNT = 3;
const CARD_COUNT = 2;

test('shows records as a table or as cards and only as cards on a small screen', () => {
  const columns = [
    { label: copy.city, value: (row: string) => row },
    { isNumeric: true, label: copy.neighborhood, value: (row: string) => row.length },
  ];
  const view = render(
    <DataView
      columns={columns}
      name="parts"
      rowKey={(row) => row}
      rowTone={(row) => (row.length > SHORT_NAME_LENGTH ? 'loss' : null)}
      rows={['Cidade Exemplo', 'Bom']}
    />,
  );
  expect(screen.getAllByRole('row')).toHaveLength(TABLE_ROW_COUNT);
  fireEvent.click(screen.getByRole('button', { name: copy.viewCards }));
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.getAllByRole('listitem')).toHaveLength(CARD_COUNT);
  view.unmount();
  smallScreen();
  render(<DataView columns={[]} name="empty" rowKey={(row: string) => row} rows={[]} />);
  render(
    <DataView
      columns={columns}
      name="small-screen"
      rowKey={(row) => row}
      rows={['Cidade Exemplo']}
    />,
  );
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.queryByRole('button', { name: copy.viewCards })).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

function ChoosableTable(props: ChoosableTableProps): ReactNode {
  const [chosenKeys, setChosenKeys] = useState<ReadonlySet<string>>(new Set());
  return (
    <DataView
      columns={[{ label: copy.city, value: (row: string) => row }]}
      isTableOnly
      name="choosable"
      rowKey={(row) => row}
      rows={props.rows}
      selection={{
        allLabel: 'Selecionar todas',
        chosenKeys,
        onChange: (keys) => {
          setChosenKeys(keys);
          props.onChange(keys);
        },
        rowLabel: (row) => `Selecionar ${row}`,
      }}
    />
  );
}

test('chooses rows one by one or all at once and marks the chosen rows', () => {
  const onChange = vi.fn<(keys: ReadonlySet<string>) => void>();
  render(<ChoosableTable onChange={onChange} rows={['Cidade Exemplo', 'Cidade Farol']} />);
  const all = screen.getByRole('checkbox', { name: 'Selecionar todas' });
  expect(all).not.toBeChecked();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Cidade Farol' }));
  expect(onChange).toHaveBeenLastCalledWith(new Set(['Cidade Farol']));
  expect(screen.getByRole('checkbox', { name: 'Selecionar Cidade Farol' })).toBeChecked();
  expect(
    screen.getByRole('checkbox', { name: 'Selecionar Cidade Farol' }).closest('tr'),
  ).toHaveAttribute('data-selected', 'true');
  fireEvent.click(all);
  expect(onChange).toHaveBeenLastCalledWith(new Set(['Cidade Exemplo', 'Cidade Farol']));
  expect(screen.getByRole('checkbox', { name: 'Selecionar todas' })).toBeChecked();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Cidade Exemplo' }));
  expect(onChange).toHaveBeenLastCalledWith(new Set(['Cidade Farol']));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar todas' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar todas' }));
  expect(onChange).toHaveBeenLastCalledWith(new Set());
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('leaves the choice of all rows off when there are no rows', () => {
  render(<ChoosableTable onChange={() => null} rows={[]} />);
  expect(screen.getByRole('checkbox', { name: 'Selecionar todas' })).not.toBeChecked();
});

type ChoosableTableProps = {
  onChange: (keys: ReadonlySet<string>) => void;
  rows: readonly string[];
};
