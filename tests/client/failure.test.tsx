import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { markupProblems } from '#tests/client/clean-markup';
import { openDialog } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';

test('shows the failure and tries the call again when the person asks', async () => {
  const worker = serveLocalWorker();
  const working = fetch;
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('offline');
  });
  openApplication('/groups');
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Algo deu errado do nosso lado',
  );
  expect(within(appBar()).getByRole('navigation')).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  vi.stubGlobal('fetch', working);
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
  await expect(screen.findByText(/Crie um grupo/u)).resolves.toBeVisible();
  expect(worker.requests).toEqual(['GET /api/groups']);
});

test.each(['/', '/groups'])(
  'asks the person to sign in at %s when the session ended',
  async (path) => {
    serveLocalWorker();
    window.sessionStorage.setItem('signInReloadAt', String(Date.now()));
    vi.stubGlobal('fetch', async () =>
      Response.json({ problems: ['signed-out'] }, { status: 401 }),
    );
    openApplication(path);
    await expect(screen.findByRole('alert')).resolves.toHaveTextContent('Entrar');
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(markupProblems(document.body.innerHTML)).toEqual([]);
  },
);

test('shows the navigation again once a call reaches the Worker with a session', async () => {
  serveLocalWorker();
  const working = fetch;
  window.sessionStorage.setItem('signInReloadAt', String(Date.now()));
  vi.stubGlobal('fetch', async () => Response.json({ problems: ['signed-out'] }, { status: 401 }));
  openApplication('/groups');
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('Entrar');
  expect(screen.queryByRole('navigation')).toBeNull();
  cleanup();
  vi.stubGlobal('fetch', working);
  openApplication('/groups');
  await expect(screen.findByText(/Crie um grupo/u)).resolves.toBeVisible();
  expect(within(appBar()).getByRole('navigation')).toBeVisible();
});

test('tells the person the session expired after a call had worked', async () => {
  serveLocalWorker();
  const working = fetch;
  openApplication('/groups');
  await expect(screen.findByRole('heading', { level: 1 })).resolves.toBeVisible();
  cleanup();
  window.sessionStorage.setItem('signInReloadAt', String(Date.now()));
  vi.stubGlobal('fetch', async () => Response.json({ problems: ['signed-out'] }, { status: 401 }));
  openApplication('/groups');
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('Sua sessão expirou');
  expect(within(alert).getByRole('button', { name: 'Entrar com Google' })).toBeVisible();
  vi.stubGlobal('fetch', working);
});

test('closes every open dialog when the session ends while the person works', async () => {
  serveLocalWorker();
  const working = fetch;
  openApplication('/groups');
  const dialog = await openDialog(
    await screen.findByRole('main'),
    copy.createGroup,
    copy.createGroup,
  );
  fireEvent.input(within(dialog).getByLabelText(copy.groupName), {
    target: { value: 'Grupo da praia' },
  });
  window.sessionStorage.setItem('signInReloadAt', String(Date.now()));
  vi.stubGlobal('fetch', async () => Response.json({ problems: ['signed-out'] }, { status: 401 }));
  fireEvent.click(within(dialog).getByRole('button', { name: copy.save }));
  await expect(screen.findByText(copy.sessionExpiredTitle)).resolves.toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('navigation')).toBeNull();
  vi.stubGlobal('fetch', working);
});
