import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy.ts';
import { Dialog, ModalDialog, Sheet } from '#source/client/design-system/dialog.tsx';
import { phoneScreen } from '#tests/client/phone-screen.ts';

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
