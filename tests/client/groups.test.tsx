import { fireEvent, screen, within } from '@solidjs/testing-library';
import { expect, test } from 'vitest';
import { createGroup, groupsOf, signIn } from '#source/application/people.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';

const OWNER_EMAIL = 'owner@example.test';

test('lists no group at first and explains how to start', async () => {
  serveLocalWorker();
  openApplication('/groups');
  await expect(screen.findByText(/Crie um grupo/u)).resolves.toBeVisible();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Grupos');
  expect(screen.getByLabelText('Nome do grupo')).toBeRequired();
  expect(document.title).toBe('Grupos · Knockdown');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('lists the groups of the person with a link to each one', async () => {
  const { ports } = serveLocalWorker();
  const owner = await signIn(ports, OWNER_EMAIL);
  const group = await createGroup(ports, owner, 'Sócios de Aracaju');
  openApplication('/groups');
  const link = await screen.findByRole('link', { name: 'Sócios de Aracaju' });
  expect(link).toHaveAttribute('href', `/groups/${group.id}`);
  expect(screen.queryByText(/Crie um grupo/u)).toBeNull();
});

test('creates a group and opens its lots', async () => {
  const worker = serveLocalWorker();
  openApplication('/groups');
  const field = await screen.findByLabelText('Nome do grupo');
  fireEvent.input(field, { target: { value: '  Sócios  ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Criar o grupo' }));
  await expect(screen.findByRole('heading', { name: 'Sócios' })).resolves.toBeVisible();
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  const [group] = await groupsOf(worker.ports, owner);
  expect(window.location.pathname).toBe(`/groups/${group?.id ?? ''}`);
  expect(worker.requests).toEqual([
    'GET /api/groups',
    'POST /api/groups',
    `GET /api/groups/${group?.id ?? ''}`,
  ]);
});

test('shows the problem when the name is blank and keeps the form', async () => {
  serveLocalWorker();
  openApplication('/groups');
  const field = await screen.findByLabelText('Nome do grupo');
  fireEvent.input(field, { target: { value: '   ' } });
  fireEvent.submit(field.closest('form') ?? field);
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent('Digite um nome.');
  expect(screen.getByRole('button', { name: 'Criar o grupo' })).toBeEnabled();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('opens the groups from the start page when the person has none', async () => {
  serveLocalWorker();
  openApplication('/');
  await expect(screen.findByText(/Crie um grupo/u)).resolves.toBeVisible();
  expect(window.location.pathname).toBe('/groups');
});

test('opens the groups menu first in the navigation with every group of the person', async () => {
  const worker = serveLocalWorker();
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  const first = await createGroup(worker.ports, owner, 'Sócios de Aracaju');
  await createGroup(worker.ports, owner, 'Família');
  openApplication(`/groups/${first.id}/board`);
  const navigation = await screen.findByRole('navigation', { name: 'Navegação' });
  const menu = navigation.querySelector('details') ?? navigation;
  expect(navigation.firstElementChild).toBe(menu);
  expect(within(navigation).queryByRole('link', { name: 'Família' })).toBeNull();
  menu.setAttribute('open', '');
  fireEvent(menu, new Event('toggle'));
  const current = await within(navigation).findByRole('link', { name: 'Sócios de Aracaju' });
  expect(current).toHaveAttribute('aria-current', 'true');
  expect(within(navigation).getByRole('link', { name: 'Família' })).not.toHaveAttribute(
    'aria-current',
  );
  expect(within(navigation).getByRole('link', { name: 'Membros e premissas' })).toHaveAttribute(
    'href',
    `/groups/${first.id}/settings`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(navigation).getByRole('link', { name: 'Todos os grupos' }));
  expect(menu).not.toHaveAttribute('open');
});
