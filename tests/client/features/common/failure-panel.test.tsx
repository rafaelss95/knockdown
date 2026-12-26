import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ApiCallError } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { markupProblems } from '#tests/client/clean-markup';
import { openDialog, typeInto } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { reportedErrors } from '#tests/client/reported-errors';

function endSession(): void {
  sessionStorage.setItem('signInReloadAt', String(Date.now()));
  vi.stubGlobal('fetch', () =>
    Promise.resolve(Response.json({ problems: ['signed-out'] }, { status: 401 })),
  );
}

test('shows the failure and tries the call again when the person asks', async () => {
  const worker = serveLocalWorker();
  const reported = reportedErrors();
  const working = fetch;
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Offline.')));
  openApplication('/groups');
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(copy.app.failedTitle);
  await waitFor(() => {
    expect(reported).toStrictEqual([expect.any(ApiCallError)]);
  });
  expect(within(appBar()).getByRole('navigation')).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  vi.stubGlobal('fetch', working);
  fireEvent.click(screen.getByRole('button', { name: copy.action.tryAgain }));
  await expect(screen.findByText(copy.group.empty)).resolves.toBeVisible();
  expect(worker.requests).toStrictEqual(['GET /api/groups']);
});

test.each(['/', '/groups'])(
  'asks the person to sign in at %s when the session ended',
  async (path) => {
    serveLocalWorker();
    const reported = reportedErrors();
    endSession();
    openApplication(path);
    await expect(screen.findByRole('alert')).resolves.toHaveTextContent(copy.account.signInTitle);
    expect(reported.every((error) => error instanceof ApiCallError)).toBe(true);
    expect(screen.queryByRole('button', { name: copy.action.tryAgain })).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  },
);

test('shows the navigation again once a call reaches the Worker with a session', async () => {
  serveLocalWorker();
  const reported = reportedErrors();
  const working = fetch;
  endSession();
  openApplication('/groups');
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(copy.account.signInTitle);
  expect(screen.queryByRole('navigation')).toBeNull();
  cleanup();
  vi.stubGlobal('fetch', working);
  openApplication('/groups');
  await expect(screen.findByText(copy.group.empty)).resolves.toBeVisible();
  expect(within(appBar()).getByRole('navigation')).toBeVisible();
  expect(reported.every((error) => error instanceof ApiCallError)).toBe(true);
});

test('tells the person the session expired after a call had worked', async () => {
  const worker = serveLocalWorker();
  openApplication('/groups');
  await expect(screen.findByRole('heading', { level: 1 })).resolves.toBeVisible();
  await worker.answered();
  cleanup();
  const reported = reportedErrors();
  endSession();
  openApplication('/groups');
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(copy.account.sessionExpiredTitle);
  expect(reported.every((error) => error instanceof ApiCallError)).toBe(true);
  expect(within(alert).getByRole('button', { name: copy.account.signInWithGoogle })).toBeVisible();
});

test('closes every open dialog when the session ends while the person works', async () => {
  serveLocalWorker();
  const reported = reportedErrors();
  openApplication('/groups');
  await expect(screen.findByText(copy.group.empty)).resolves.toBeVisible();
  const dialog = await openDialog(await screen.findByRole('main'), copy.group.create);
  typeInto(within(dialog).getByLabelText(copy.group.name), 'Grupo da praia');
  endSession();
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(copy.account.sessionExpiredTitle)).resolves.toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('navigation')).toBeNull();
  expect(reported.every((error) => error instanceof ApiCallError)).toBe(true);
});
