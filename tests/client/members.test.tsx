import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { dialogClosed, openDialog } from '#tests/client/controls.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { panelSection } from '#tests/client/sections.ts';
import { apiClient, newGroupPath } from '#tests/support/api-client.ts';

const PARTNER_EMAIL = 'partner@example.test';

async function openMembers(): Promise<string> {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  openApplication(`/groups/${groupId}/settings`);
  await screen.findByRole('heading', { level: 1, name: 'Partners' });
  return groupId;
}

function section(name: string): HTMLElement {
  return panelSection(name);
}

test('adds a member and refuses an invalid e-mail', async () => {
  const groupId = await openMembers();
  const members = section('Sócios');
  expect(members).toHaveTextContent('owner@example.test');
  expect(window.location.pathname).toBe(`/groups/${groupId}/settings`);
  const invite = await openDialog(document.body, 'Convidar por e-mail');
  const email = within(invite).getByLabelText('E-mail');
  fireEvent.input(email, { target: { value: 'nobody' } });
  fireEvent.submit(email.closest('form') ?? invite);
  await expect(within(invite).findByRole('alert')).resolves.toHaveTextContent(
    'Digite um e-mail válido.',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(email, { target: { value: 'partner@example.test' } });
  fireEvent.click(within(invite).getByRole('button', { name: 'Salvar' }));
  await dialogClosed();
  await waitFor(() => {
    expect(section('Sócios')).toHaveTextContent('partner@example.test');
  });
  const toast = await screen.findByText('Pessoa adicionada ao grupo.');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(toast.closest('.toast')?.querySelector('.toast-close') ?? toast);
  await waitFor(() => {
    expect(screen.queryByText('Pessoa adicionada ao grupo.')).toBeNull();
  });
  expect(within(section('Sócios')).getByText('Admin')).not.toHaveAttribute('data-example');
  expect(within(section('Sócios')).getByText('sócio')).not.toHaveAttribute('data-example');
  expect(section('Métricas do piloto')).toHaveTextContent('Não calculado');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('lets the admin rename the group and shows the admin in the summary', async () => {
  await openMembers();
  expect(screen.getByText('1 membro · admin: owner')).toBeVisible();
  const edit = await openDialog(document.body, 'Editar grupo');
  expect(
    within(edit).getByText('Convites, sócios e premissas são gerenciados nas respectivas seções.'),
  ).toBeVisible();
  const name = within(edit).getByLabelText('Nome');
  expect(name).toHaveValue('Partners');
  fireEvent.input(name, { target: { value: ' ' } });
  fireEvent.submit(name.closest('form') ?? edit);
  await expect(within(edit).findByRole('alert')).resolves.toHaveTextContent(
    'Digite um nome de 1 a 60 caracteres.',
  );
  fireEvent.input(name, { target: { value: 'Grupo Aracaju' } });
  fireEvent.click(within(edit).getByRole('button', { name: 'Salvar' }));
  await dialogClosed();
  await expect(
    screen.findByRole('heading', { level: 1, name: 'Grupo Aracaju' }),
  ).resolves.toBeVisible();
  await expect(screen.findByText('Grupo renomeado.')).resolves.toBeVisible();
});

test('shows a partner the group without the way to edit it', async () => {
  const worker = serveLocalWorker(undefined, PARTNER_EMAIL);
  const owner = apiClient(worker.ports);
  const groupPath = await newGroupPath(owner);
  await owner.post(`${groupPath}/members`, { email: PARTNER_EMAIL });
  openApplication(`${groupPath.replace('/api', '')}/settings`);
  await expect(screen.findByRole('heading', { level: 1, name: 'Partners' })).resolves.toBeVisible();
  expect(screen.getByText('2 membros · admin: owner')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Editar grupo' })).toBeNull();
  const refused = await apiClient(worker.ports, PARTNER_EMAIL).post(`${groupPath}/name`, {
    name: 'Outro nome',
  });
  await expect(refused.json()).resolves.toEqual({ problems: ['admin-only'] });
});

test('lets the admin pass the role on, step down, and remove a member', async () => {
  const worker = serveLocalWorker();
  const owner = apiClient(worker.ports);
  const groupPath = await newGroupPath(owner);
  await owner.post(`${groupPath}/members`, { email: PARTNER_EMAIL });
  await owner.post(`${groupPath}/members`, { email: 'third@example.test' });
  openApplication(`${groupPath.replace('/api', '')}/settings`);
  await expect(screen.findByText('3 membros · admin: owner')).resolves.toBeVisible();
  const members = section('Sócios');
  const partnerRow = within(members).getByText(PARTNER_EMAIL).closest('tr') ?? members;
  fireEvent.click(within(partnerRow).getByRole('button', { name: 'Tornar admin' }));
  await expect(screen.findByText('3 membros · admin: owner, partner')).resolves.toBeVisible();
  const thirdRow = within(section('Sócios')).getByText('third@example.test').closest('tr');
  const confirm = await openDialog(thirdRow ?? document.body, 'Remover', 'Remover do grupo');
  expect(within(confirm).getByText(/third perde o acesso aos lotes/u)).toBeVisible();
  fireEvent.click(within(confirm).getByRole('button', { name: 'Confirmar' }));
  await expect(screen.findByText('2 membros · admin: owner, partner')).resolves.toBeVisible();
  const ownerRow = within(section('Sócios')).getByText('owner@example.test').closest('tr');
  fireEvent.click(within(ownerRow ?? document.body).getByRole('button', { name: 'Tornar sócio' }));
  await expect(
    screen.findByText('Seu papel agora é sócio. As ações de admin saíram da tela.'),
  ).resolves.toBeVisible();
  expect(screen.queryByRole('button', { name: 'Editar grupo' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Convidar por e-mail' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Tornar sócio' })).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
