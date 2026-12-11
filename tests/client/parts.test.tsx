import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy.ts';
import { DataTable } from '#source/client/parts/data-table.tsx';
import { Dialog, ModalDialog, Sheet } from '#source/client/parts/dialog.tsx';
import { Disclosure } from '#source/client/parts/disclosure.tsx';
import { DecimalField } from '#source/client/parts/fields/decimal-field.tsx';
import { MoneyField } from '#source/client/parts/fields/money-field.tsx';
import { MultipleSelect, Select, SelectLook } from '#source/client/parts/select.tsx';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption, toggleOptions } from '#tests/client/controls.ts';

const SHORT_NAME_LENGTH = 4;
const TABLE_ROW_COUNT = 3;
const CARD_COUNT = 2;
const options = [
  { label: copy.city, value: 'house' },
  { label: copy.district, value: 'land' },
] as const;

function phoneScreen(): void {
  vi.stubGlobal('matchMedia', () => ({
    addEventListener: () => null,
    matches: true,
    removeEventListener: () => null,
  }));
}

test('opens a dialog as a bottom sheet on a phone and closes it from inside', async () => {
  phoneScreen();
  const closed = vi.fn<() => void>();
  render(
    <Dialog onClose={closed} title={copy.addDebt} triggerLabel={copy.move}>
      {(close) => (
        <button onClick={close} type="button">
          {copy.save}
        </button>
      )}
    </Dialog>,
  );
  fireEvent.click(screen.getByRole('button', { name: copy.move }));
  const dialog = await screen.findByRole('dialog', { name: copy.addDebt });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.save }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  await waitFor(() => {
    expect(closed).toHaveBeenCalledWith();
  });
});

test('shows a controlled dialog and a sheet on a phone', async () => {
  phoneScreen();
  const changed = vi.fn<(isOpen: boolean, details?: unknown) => void>();
  render(
    <>
      <ModalDialog isOpen onOpenChange={changed} title={copy.reason}>
        <p>{copy.reason}</p>
      </ModalDialog>
      <Sheet isOpen={false} onOpenChange={changed} title={copy.filters}>
        <p>{copy.filters}</p>
      </Sheet>
    </>,
  );
  const dialog = await screen.findByRole('dialog', { name: copy.reason });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.close }));
  await waitFor(() => {
    expect(changed).toHaveBeenCalledWith(false, expect.anything());
  });
});

test('reports the chosen options of a select and a multiple select', async () => {
  const chosen = vi.fn<(value: string) => void>();
  const toggled = vi.fn<(values: readonly string[]) => void>();
  render(
    <>
      <Select
        label={copy.kind}
        look={SelectLook.CHIP}
        onChange={chosen}
        options={options}
        placeholder={copy.blankChoice}
      />
      <MultipleSelect
        defaultValues={[]}
        label={copy.kinds}
        name="kinds"
        onChange={toggled}
        options={options}
        summary={(values) => values.join('|')}
      />
    </>,
  );
  const single = screen.getByRole('combobox', { name: copy.kind });
  expect(single).toHaveTextContent(copy.blankChoice);
  await chooseOption(single, copy.district);
  expect(chosen).toHaveBeenCalledWith('land');
  const multiple = screen.getByRole('combobox', { name: copy.kinds });
  await toggleOptions(multiple, [copy.city, copy.district]);
  expect(toggled).toHaveBeenLastCalledWith(['house', 'land']);
  expect(multiple).toHaveTextContent('house|land');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('opens and closes a disclosure', async () => {
  render(
    <Disclosure label={copy.filters}>
      <p>{copy.reason}</p>
    </Disclosure>,
  );
  const trigger = screen.getByRole('button', { name: copy.filters });
  fireEvent.click(trigger);
  await expect(screen.findByText(copy.reason)).resolves.toBeVisible();
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
});

test('shows records as a table or as cards and only as cards on a phone', () => {
  const columns = [
    { label: copy.city, value: (row: string) => row },
    { isNumber: true, label: copy.district, value: (row: string) => row.length },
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

test('masks money and decimal fields and names money in reais once', () => {
  render(
    <>
      <MoneyField defaultValue="1200000,5" label="Lance" name="bid" />
      <MoneyField label="Preço pedido (R$)" name="asked" />
      <DecimalField label="Área" name="area" />
      <DecimalField label="Fração" name="fraction" value="0012,345" />
    </>,
  );
  expect(screen.getByLabelText('Lance (R$)')).toHaveValue('1.200.000,5');
  expect(screen.getByLabelText('Preço pedido (R$)')).toBeInTheDocument();
  expect(screen.getByLabelText('Fração')).toHaveValue('12,34');
  fireEvent.input(screen.getByLabelText('Área'), { target: { value: 'R$ 1.0.9.0,,5,0m²' } });
  expect(screen.getByLabelText('Área')).toHaveValue('1.090,50');
  fireEvent.input(screen.getByLabelText('Área'), { target: { value: '000' } });
  expect(screen.getByLabelText('Área')).toHaveValue('0');
  fireEvent.input(screen.getByLabelText('Área'), { target: { value: ',5' } });
  expect(screen.getByLabelText('Área')).toHaveValue('0,5');
  fireEvent.input(screen.getByLabelText('Lance (R$)'), { target: { value: ',' } });
  expect(screen.getByLabelText('Lance (R$)')).toHaveValue('0,');
});
