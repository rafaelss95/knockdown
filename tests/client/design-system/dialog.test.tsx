import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { Dialog, DialogCancel, DialogForm, Sheet } from '#source/client/design-system/dialog';
import { DialogRouterProvider, dialogRoute } from '#source/client/design-system/dialog-route';
import { TextField } from '#source/client/design-system/text-field';
import { smallScreen } from '#tests/client/small-screen';

const PLAIN_ROUTE = 'plain';
const MOVE_ROUTE = 'move';
const NEW_DEBT_ROUTE = 'new-debt';
const SUBMIT_COUNT = 1;

test('opens a dialog as a bottom sheet on a small screen and closes it from inside', async () => {
  smallScreen();
  const closed = vi.fn<() => void>();
  render(
    <Dialog
      onClose={closed}
      route={PLAIN_ROUTE}
      title={copy.debt.add}
      triggerLabel={copy.action.move}
    >
      {(close) => (
        <button onClick={close} type="button">
          {copy.action.save}
        </button>
      )}
    </Dialog>,
  );
  fireEvent.click(screen.getByRole('button', { name: copy.action.move }));
  const dialog = await screen.findByRole('dialog', { name: copy.debt.add });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  await waitFor(() => {
    expect(closed).toHaveBeenCalledWith();
  });
});

test('shows a controlled dialog and a sheet on a small screen', async () => {
  smallScreen();
  const changed = vi.fn<(isOpen: boolean) => void>();
  render(
    <>
      <Dialog isOpen onOpenChange={changed} route={PLAIN_ROUTE} title={copy.common.reason}>
        <p>{copy.common.reason}</p>
      </Dialog>
      <Sheet isOpen={false} onOpenChange={changed} route={PLAIN_ROUTE} title={copy.filter.title}>
        <p>{copy.filter.title}</p>
      </Sheet>
    </>,
  );
  const dialog = await screen.findByRole('dialog', { name: copy.common.reason });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.close }));
  await waitFor(() => {
    expect(changed).toHaveBeenCalledWith(false);
  });
});

test('writes an open dialog into the route and closes it from there', async () => {
  const registered: string[] = [];
  const routes: string[] = [];
  const router = {
    close: (route: string) => {
      routes.splice(routes.indexOf(route), 1);
    },
    hold: vi.fn<() => () => void>(() => vi.fn<() => void>()),
    open: (route: string) => {
      routes.push(route);
    },
    openRoutes: routes,
    register: (route: string) => {
      registered.push(route);
      return () => {
        registered.splice(registered.indexOf(route), 1);
      };
    },
  };
  const { rerender } = render(
    <DialogRouterProvider value={{ ...router, openRoutes: [...routes] }}>
      <Dialog route={NEW_DEBT_ROUTE} title={copy.debt.add} triggerLabel={copy.debt.add}>
        <p>{copy.common.reason}</p>
      </Dialog>
    </DialogRouterProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: copy.debt.add }));
  expect(routes).toEqual([NEW_DEBT_ROUTE]);
  expect(registered).toEqual([NEW_DEBT_ROUTE]);
  await expect(screen.findByRole('dialog', { name: copy.debt.add })).resolves.toBeVisible();
  rerender(
    <DialogRouterProvider value={{ ...router, openRoutes: [...routes] }}>
      <Dialog route={NEW_DEBT_ROUTE} title={copy.debt.add} triggerLabel={copy.debt.add}>
        <p>{copy.common.reason}</p>
      </Dialog>
    </DialogRouterProvider>,
  );
  const dialog = await screen.findByRole('dialog', { name: copy.debt.add });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.close }));
  expect(routes).toEqual([]);
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

test('asks a controlled dialog to open when the route names it and mirrors it after', async () => {
  const opened: string[] = [];
  const changed = vi.fn<(isOpen: boolean) => void>();
  const router = {
    close: vi.fn<(route: string) => void>(),
    hold: vi.fn<() => () => void>(() => vi.fn<() => void>()),
    open: (route: string) => {
      opened.push(route);
    },
    openRoutes: [MOVE_ROUTE],
    register: vi.fn<(route: string) => () => void>(() => vi.fn<() => void>()),
  };
  const { rerender } = render(
    <DialogRouterProvider value={router}>
      <Sheet isOpen={false} onOpenChange={changed} route={MOVE_ROUTE} title={copy.filter.title}>
        <p>{copy.filter.title}</p>
      </Sheet>
    </DialogRouterProvider>,
  );
  await waitFor(() => {
    expect(changed).toHaveBeenCalledWith(true);
  });
  expect(router.close).not.toHaveBeenCalled();
  rerender(
    <DialogRouterProvider value={router}>
      <Sheet isOpen onOpenChange={changed} route={MOVE_ROUTE} title={copy.filter.title}>
        <p>{copy.filter.title}</p>
      </Sheet>
    </DialogRouterProvider>,
  );
  await expect(screen.findByRole('dialog', { name: copy.filter.title })).resolves.toBeVisible();
  expect(opened).toEqual([MOVE_ROUTE]);
  expect(dialogRoute('field', 'floor')).toBe('field.floor');
});

test('locks a dialog form while it saves', async () => {
  let finish = (): void => undefined;
  const saved = vi.fn<() => Promise<void>>(
    async () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  render(
    <Dialog route={PLAIN_ROUTE} title={copy.debt.add} triggerLabel={copy.debt.add}>
      {(close) => (
        <DialogForm
          actions={
            <>
              <DialogCancel onClick={close} />
              <Button isSubmit>{copy.action.save}</Button>
            </>
          }
          onSubmit={saved}
        >
          <TextField label={copy.common.reason} name="reason" />
        </DialogForm>
      )}
    </Dialog>,
  );
  fireEvent.click(screen.getByRole('button', { name: copy.debt.add }));
  const dialog = await screen.findByRole('dialog', { name: copy.debt.add });
  const form = dialog.querySelector('form') ?? dialog;
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(saved).toHaveBeenCalledTimes(SUBMIT_COUNT);
  await waitFor(() => {
    expect(form).toHaveAttribute('aria-busy', 'true');
  });
  expect(within(dialog).getByRole('button', { name: copy.action.cancel })).toBeDisabled();
  expect(within(dialog).getByRole('button', { name: copy.action.save })).toHaveAttribute(
    'aria-busy',
    'true',
  );
  fireEvent.keyDown(dialog, { key: 'Escape' });
  expect(screen.getByRole('dialog', { name: copy.debt.add })).toBeVisible();
  finish();
  await waitFor(() => {
    expect(form).not.toHaveAttribute('aria-busy');
  });
  expect(within(dialog).getByRole('button', { name: copy.action.cancel })).toBeEnabled();
});
