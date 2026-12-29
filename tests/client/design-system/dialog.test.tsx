import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import type { DialogRouter } from '#source/client/design-system/dialog-route';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { Dialog } from '#source/client/design-system/dialog';
import { DialogForm } from '#source/client/design-system/dialog-form';
import { DialogRouterProvider, dialogRoute } from '#source/client/design-system/dialog-route';
import { Sheet } from '#source/client/design-system/sheet';
import { TextField } from '#source/client/design-system/text-field';
import { screenCopy } from '#source/client/texts/screen-copy';
import { smallScreen } from '#tests/client/small-screen';
import { required } from '#tests/support/required';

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
    <DialogRouterProvider value={{ ...router, openRoutes: [...routes] }}>
      <Dialog route={NEW_DEBT_ROUTE} title={screenCopy.debt.add} triggerLabel={screenCopy.debt.add}>
        <p>{copy.common.reason}</p>
      </Dialog>
    </DialogRouterProvider>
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
  const router = movingRouter();
  render(
    <DialogRouterProvider value={router}>
      <OpeningSheet />
    </DialogRouterProvider>,
  );
  await expect(
    screen.findByRole('dialog', { name: screenCopy.filter.title }),
  ).resolves.toBeVisible();
  expect(router.close).not.toHaveBeenCalled();
  expect(router.open).toHaveBeenCalledWith(MOVE_ROUTE);
  expect(dialogRoute('field', 'floor')).toBe('field=floor');
});

test('takes a route out of the address when its controlled dialog has nothing to open', () => {
  const router = movingRouter();
  const changed = vi.fn<(isOpen: boolean) => void>();
  render(
    <DialogRouterProvider value={router}>
      <Sheet
        isOpen={false}
        onOpenChange={changed}
        route={MOVE_ROUTE}
        title={screenCopy.filter.title}
      >
        <p>{screenCopy.filter.title}</p>
      </Sheet>
    </DialogRouterProvider>,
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

function movingRouter(): DialogRouter {
  return {
    close: vi.fn<(route: string) => void>(),
    hold: vi.fn<() => () => void>(() => vi.fn<() => void>()),
    open: vi.fn<(route: string) => void>(),
    openRoutes: [MOVE_ROUTE],
    register: vi.fn<(route: string) => () => void>(() => vi.fn<() => void>()),
  };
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
  const form = required(dialog.querySelector('form'));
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
