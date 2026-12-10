import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { createGroup, groupsOf, signIn } from '#source/application/people.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { openDialog } from '#tests/client/controls.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';

const OWNER_EMAIL = 'owner@example.test';
const FIRST_REQUEST_COUNT = 2;

test('lists no group at first and explains how to start', async () => {
  serveLocalWorker();
  openApplication('/groups');
  await expect(screen.findByText(/Crie um grupo/u)).resolves.toBeVisible();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Grupos');
  const dialog = await openDialog(document.body, 'Criar o grupo');
  expect(within(dialog).getByLabelText('Nome do grupo')).toBeRequired();
  expect(document.title).toBe('Grupos · knockdown');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('lists the groups of the person with a link to each one', async () => {
  const { ports } = serveLocalWorker();
  const owner = await signIn(ports, OWNER_EMAIL);
  const group = await createGroup(ports, owner, 'Sócios de Aracaju');
  openApplication('/groups');
  const link = await within(screen.getByRole('main')).findByRole('link', {
    name: 'Sócios de Aracaju',
  });
  expect(link).toHaveAttribute('href', `/groups/${group.id}`);
  expect(screen.queryByText(/Crie um grupo/u)).toBeNull();
});

test('creates a group and opens its lots', async () => {
  const worker = serveLocalWorker();
  openApplication('/groups');
  await screen.findByText(/Crie um grupo/u);
  const dialog = await openDialog(document.body, 'Criar o grupo');
  fireEvent.input(within(dialog).getByLabelText('Nome do grupo'), {
    target: { value: '  Sócios  ' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Criar o grupo' }));
  await expect(screen.findByRole('heading', { name: 'Sócios' })).resolves.toBeVisible();
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  const [group] = await groupsOf(worker.ports, owner);
  expect(window.location.pathname).toBe(`/groups/${group?.id ?? ''}`);
  expect(worker.requests.slice(0, FIRST_REQUEST_COUNT)).toEqual([
    'GET /api/groups',
    'POST /api/groups',
  ]);
  expect(worker.requests.slice(FIRST_REQUEST_COUNT).toSorted()).toEqual(
    ['GET /api/groups', `GET /api/groups/${group?.id ?? ''}`].toSorted(),
  );
});

test('shows the problem when the name is blank and keeps the form', async () => {
  serveLocalWorker();
  openApplication('/groups');
  await screen.findByText(/Crie um grupo/u);
  const dialog = await openDialog(document.body, 'Criar o grupo');
  const field = within(dialog).getByLabelText('Nome do grupo');
  fireEvent.input(field, { target: { value: '   ' } });
  fireEvent.submit(field.closest('form') ?? field);
  await expect(within(dialog).findByRole('alert')).resolves.toHaveTextContent('Digite um nome.');
  expect(within(dialog).getByRole('button', { name: 'Criar o grupo' })).toBeEnabled();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('opens the groups from the start page when the person has none', async () => {
  serveLocalWorker();
  openApplication('/');
  await expect(screen.findByText(/Crie um grupo/u)).resolves.toBeVisible();
  expect(window.location.pathname).toBe('/groups');
});
