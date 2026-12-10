import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption } from '#tests/client/controls.ts';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { apiClient, newGroupPath } from '#tests/support/api-client.ts';

const PRICE_IN_CENTS = 12_000_000;

function type(label: string, value: string): void {
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
}

test('adds a lot by hand and opens it', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  openApplication(`/groups/${groupId}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  expect(within(appBar()).getByRole('link', { name: 'Lotes' })).toHaveAttribute(
    'href',
    `/groups/${groupId}`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type('Logradouro', 'Rua Nova');
  type('Número', '9');
  fireEvent.submit(screen.getByLabelText('Logradouro').closest('form') ?? document.body);
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Digite o estado com duas letras, como SE.',
  );
  await chooseOption(screen.getByLabelText('Estado'), 'SE');
  type('Cidade', 'Aracaju');
  type('Preço', '120.000,00');
  await chooseOption(screen.getByLabelText('Tipo de imóvel'), 'Terreno');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /^Terreno · /u }),
  ).resolves.toBeVisible();
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/opportunities/${opportunity?.id ?? ''}`);
  });
  expect(opportunity?.lot.priceInCents).toBe(PRICE_IN_CENTS);
});

test('fills the address from the CEP and keeps what the person typed', async () => {
  const worker = serveLocalWorker();
  const workerFetch = globalThis.fetch;
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) => {
    if (input.startsWith('https://viacep.com.br/')) {
      return Response.json({
        bairro: 'Centro',
        localidade: 'Aracaju',
        logradouro: 'Rua Nova',
        uf: 'SE',
      });
    }
    if (input.startsWith('https://servicodados.ibge.gov.br/')) {
      return Response.json([{ nome: 'Aracaju' }, { nome: 'Lagarto' }]);
    }
    return workerFetch(input, options);
  });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  openApplication(`/groups/${groupId}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  type('Cidade', 'Itabaiana');
  type('CEP', '4900');
  type('CEP', '49000-000');
  await waitFor(() => {
    expect(screen.getByLabelText('Logradouro')).toHaveValue('Rua Nova');
  });
  expect(screen.getByLabelText('Bairro')).toHaveValue('Centro');
  expect(screen.getByLabelText('Estado')).toHaveTextContent('SE');
  await waitFor(() => {
    expect(screen.getByLabelText('Cidade')).toHaveTextContent('Itabaiana');
  });
  type('Número', '9');
  type('Complemento', 'Apto 302');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await screen.findByRole('heading', { level: 1, name: /Rua Nova|Apartamento/u });
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunity?.lot.address).toBe('Rua Nova, 9, Apto 302 · CEP 49000-000');
});
