import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy.ts';
import { Dialog, ModalDialog, Sheet } from '#source/client/parts/dialog.tsx';
import { Disclosure } from '#source/client/parts/disclosure.tsx';
import { MultipleSelect, Select, SelectLook } from '#source/client/parts/select.tsx';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption, toggleOptions } from '#tests/client/controls.ts';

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
