import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';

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
  expect(within(alert).getByRole('link', { name: 'Entrar com Google' })).toHaveAttribute(
    'href',
    '/groups',
  );
  vi.stubGlobal('fetch', working);
});
