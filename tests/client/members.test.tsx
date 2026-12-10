import { fireEvent, screen, waitFor, within } from '@solidjs/testing-library';
import { expect, test } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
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
  return screen.getByRole('heading', { level: 2, name }).closest('section') ?? document.body;
}

test('adds a member and refuses an invalid e-mail', async () => {
  const groupId = await openMembers();
  const members = section('Membros');
  expect(members).toHaveTextContent('owner@example.test');
  expect(screen.getByRole('link', { name: 'Membros e premissas' })).toHaveAttribute(
    'href',
    `/groups/${groupId}/settings`,
  );
  const email = within(members).getByLabelText('E-mail');
  fireEvent.input(email, { target: { value: 'nobody' } });
  fireEvent.submit(email.closest('form') ?? members);
  await expect(within(members).findByRole('alert')).resolves.toHaveTextContent(
    'Digite um e-mail válido.',
  );
  fireEvent.input(email, { target: { value: 'partner@example.test' } });
  fireEvent.click(within(members).getByRole('button', { name: 'Adicionar membro' }));
  await waitFor(() => {
    expect(section('Membros')).toHaveTextContent('partner@example.test');
  });
  expect(within(section('Membros')).getByLabelText('E-mail')).toHaveValue('');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('changes a decision rule and the saved search', async () => {
  await openMembers();
  const rules = section('Regras de decisão');
  const [firstRule] = within(rules).getAllByRole('combobox');
  fireEvent.change(firstRule ?? rules, { target: { value: 'everyone' } });
  fireEvent.click(within(rules).getAllByRole('button', { name: 'Salvar' })[0] ?? rules);
  await waitFor(() => {
    expect(within(section('Regras de decisão')).getAllByRole('combobox')[0]).toHaveValue(
      'everyone',
    );
  });
  const search = section('Busca salva');
  fireEvent.input(within(search).getByLabelText(/^Estados/u), { target: { value: 'se, al' } });
  fireEvent.input(within(search).getByLabelText(/^Cidades/u), {
    target: { value: 'Aracaju, , Maceió' },
  });
  fireEvent.click(within(search).getByRole('checkbox', { name: 'Apartamento' }));
  fireEvent.input(within(search).getByLabelText('Preço máximo'), {
    target: { value: '150.000,00' },
  });
  fireEvent.click(within(search).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(within(section('Busca salva')).getByLabelText(/^Estados/u)).toHaveValue('SE, AL');
  });
  expect(within(section('Busca salva')).getByLabelText(/^Cidades/u)).toHaveValue('Aracaju, Maceió');
  expect(
    within(section('Busca salva')).getByRole('checkbox', { name: 'Apartamento' }),
  ).toBeChecked();
  expect(section('Métricas do piloto')).toHaveTextContent('Não calculado');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
