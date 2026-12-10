import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { dialogClosed, openDialog } from '#tests/client/controls.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { panelSection } from '#tests/client/sections.ts';
import { apiClient, newGroupPath } from '#tests/support/api-client.ts';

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
  expect(within(section('Sócios')).getByText('Admin')).toHaveAttribute('data-example', 'true');
  expect(within(section('Sócios')).getByText('sócio')).toHaveAttribute('data-example', 'true');
  expect(section('Métricas do piloto')).toHaveTextContent('Não calculado');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
