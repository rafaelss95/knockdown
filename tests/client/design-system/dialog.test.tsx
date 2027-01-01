import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { Dialog } from '#source/client/design-system/dialog';
import { DialogForm } from '#source/client/design-system/dialog-form';
import { Sheet } from '#source/client/design-system/sheet';
import { TextField } from '#source/client/design-system/text-field';
import { WindowRouterProvider, windowRoute } from '#source/client/design-system/window-route';
import { screenCopy } from '#source/client/texts/screen-copy';
import { addressRouter } from '#tests/client/address-router';
import { formAround } from '#tests/client/parts';
import { smallScreen } from '#tests/client/small-screen';

const PLAIN_ROUTE = 'plain';
const MOVE_ROUTE = 'move';
const NEW_DEBT_ROUTE = 'new-debt';

test('opens a dialog as a bottom sheet on a small screen and closes it from inside', async () => {
  smallScreen();
  const closed = vi.fn<() => void>();
  render(
    <Dialog
      onClose={closed}
      route={PLAIN_ROUTE}
      title={screenCopy.debt.add}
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
  const dialog = await screen.findByRole('dialog', { name: screenCopy.debt.add });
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
      <Sheet
        isOpen={false}
        onOpenChange={changed}
        route={PLAIN_ROUTE}
        title={screenCopy.filter.title}
      >
        <p>{screenCopy.filter.title}</p>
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
    close: (route: string): void => {
      routes.splice(routes.indexOf(route), 1);
    },
    hold: vi.fn<() => () => void>(() => vi.fn<() => void>()),
    open: (route: string): void => {
      routes.push(route);
    },
    openRoutes: routes,
    register: (route: string) => {
      registered.push(route);
      return (): void => {
        registered.splice(registered.indexOf(route), 1);
      };
    },
  };
  const routed = (): ReactNode => (
    <WindowRouterProvider value={{ ...router, openRoutes: [...routes] }}>
      <Dialog route={NEW_DEBT_ROUTE} title={screenCopy.debt.add} triggerLabel={screenCopy.debt.add}>
        <p>{copy.common.reason}</p>
      </Dialog>
    </WindowRouterProvider>
  );
  const { rerender } = render(routed());
  fireEvent.click(screen.getByRole('button', { name: screenCopy.debt.add }));
  expect(routes).toStrictEqual([NEW_DEBT_ROUTE]);
  expect(registered).toStrictEqual([NEW_DEBT_ROUTE]);
  await expect(screen.findByRole('dialog', { name: screenCopy.debt.add })).resolves.toBeVisible();
  rerender(routed());
  const dialog = await screen.findByRole('dialog', { name: screenCopy.debt.add });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.close }));
  expect(routes).toStrictEqual([]);
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

test('asks a controlled dialog to open when the route names it and mirrors it after', async () => {
  const router = addressRouter(MOVE_ROUTE);
  render(
    <WindowRouterProvider value={router}>
      <OpeningSheet />
    </WindowRouterProvider>,
  );
  await expect(
    screen.findByRole('dialog', { name: screenCopy.filter.title }),
  ).resolves.toBeVisible();
  expect(router.close).not.toHaveBeenCalled();
  expect(router.open).toHaveBeenCalledWith(MOVE_ROUTE);
  expect(windowRoute('field', 'floor')).toBe('field=floor');
});

test('takes a window out of the address when it has nothing to open', () => {
  const router = addressRouter(MOVE_ROUTE);
  const changed = vi.fn<(isOpen: boolean) => void>();
  render(
    <WindowRouterProvider value={router}>
      <Sheet
        isOpen={false}
        onOpenChange={changed}
        route={MOVE_ROUTE}
        title={screenCopy.filter.title}
      >
        <p>{screenCopy.filter.title}</p>
      </Sheet>
    </WindowRouterProvider>,
  );
  expect(changed).toHaveBeenCalledWith(true);
  expect(router.close).toHaveBeenCalledWith(MOVE_ROUTE);
  expect(router.open).not.toHaveBeenCalled();
});

function OpeningSheet(): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      route={MOVE_ROUTE}
      title={screenCopy.filter.title}
    >
      <p>{screenCopy.filter.title}</p>
    </Sheet>
  );
}

test('locks a dialog form while it saves', async () => {
  const saving = Promise.withResolvers<null>();
  const saved = vi.fn<() => Promise<null>>(() => saving.promise);
  render(
    <Dialog route={PLAIN_ROUTE} title={screenCopy.debt.add} triggerLabel={screenCopy.debt.add}>
      {(close) => (
        <DialogForm.Root
          actions={
            <>
              <DialogForm.Cancel onClick={close} />
              <Button isSubmit>{copy.action.save}</Button>
            </>
          }
          onSubmit={saved}
        >
          <TextField label={copy.common.reason} maximumLength={60} name="reason" />
        </DialogForm.Root>
      )}
    </Dialog>,
  );
  fireEvent.click(screen.getByRole('button', { name: screenCopy.debt.add }));
  const dialog = await screen.findByRole('dialog', { name: screenCopy.debt.add });
  const form = formAround(within(dialog).getByLabelText(copy.common.reason));
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(saved).toHaveBeenCalledOnce();
  await waitFor(() => {
    expect(form).toHaveAttribute('aria-busy', 'true');
  });
  expect(within(dialog).getByRole('button', { name: copy.action.cancel })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  expect(within(dialog).getByRole('button', { name: copy.action.save })).toHaveAttribute(
    'aria-busy',
    'true',
  );
  fireEvent.keyDown(dialog, { key: 'Escape' });
  expect(screen.getByRole('dialog', { name: screenCopy.debt.add })).toBeVisible();
  saving.resolve(null);
  await waitFor(() => {
    expect(form).not.toHaveAttribute('aria-busy');
  });
  expect(within(dialog).getByRole('button', { name: copy.action.cancel })).toBeEnabled();
});
