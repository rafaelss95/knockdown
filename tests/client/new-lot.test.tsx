import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption } from '#tests/client/controls.ts';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { apiClient, newGroupPath } from '#tests/support/api-client.ts';

const PRICE_IN_CENTS = 12_000_000;
const FLOOR_NUMBER = 3;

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
  await chooseOption(screen.getByLabelText('Estado'), 'Sergipe');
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

test('fills the address from the CEP and locks what it brought', async () => {
  const worker = serveLocalWorker();
  const workerFetch = globalThis.fetch;
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) => {
    if (input.startsWith('https://viacep.com.br/')) {
      return Response.json({
        bairro: '',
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
  expect(screen.getByLabelText('Cidade')).toBeDisabled();
  type('Bairro', 'Siqueira Campos');
  type('CEP', '4900');
  type('CEP', '49000-000');
  await waitFor(() => {
    expect(screen.getByLabelText('Logradouro')).toHaveValue('Rua Nova');
  });
  expect(screen.getByLabelText('Logradouro')).toBeDisabled();
  expect(screen.getByLabelText('Bairro')).toHaveValue('');
  expect(screen.getByLabelText('Bairro')).toBeEnabled();
  expect(screen.getByLabelText('Estado')).toHaveTextContent('Sergipe');
  await waitFor(() => {
    expect(screen.getByLabelText('Cidade')).toHaveTextContent('Aracaju');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type('Bairro', 'Centro');
  type('Número', '9');
  type('Complemento', 'Apto 302');
  type('Andar', '3');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await screen.findByRole('heading', { level: 1, name: /Rua Nova|Apartamento/u });
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunity?.lot.address).toBe('Rua Nova, 9, Apto 302 · CEP 49000-000');
  expect(opportunity?.lot.city).toBe('Aracaju');
  expect(opportunity?.lot.district).toBe('Centro');
  expect(opportunity?.lot.floorNumber).toBe(FLOOR_NUMBER);
});

test('clears the city and the district when the state changes and unlocks on a new CEP', async () => {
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
      return Response.json([]);
    }
    return workerFetch(input, options);
  });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`${groupPath.replace('/api', '')}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  type('CEP', '49000000');
  await waitFor(() => {
    expect(screen.getByLabelText('Bairro')).toBeDisabled();
  });
  type('CEP', '4900000');
  await waitFor(() => {
    expect(screen.getByLabelText('Bairro')).toBeEnabled();
  });
  expect(screen.getByLabelText('Bairro')).toHaveValue('Centro');
  await chooseOption(screen.getByLabelText('Estado'), 'Alagoas');
  expect(screen.getByLabelText('Bairro')).toHaveValue('');
  expect(screen.getByLabelText('Cidade')).toHaveValue('');
  expect(screen.getByLabelText('Cidade')).toBeEnabled();
  await chooseOption(screen.getByLabelText('Tipo de imóvel'), 'Casa');
  expect(screen.queryByLabelText('Andar')).toBeNull();
});

test('keeps only digits in number fields and shapes the CEP as it is typed', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`${groupPath.replace('/api', '')}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  type('Andar', '1a2º');
  expect(screen.getByLabelText('Andar')).toHaveValue('12');
  type('Andar', '123');
  expect(screen.getByLabelText('Andar')).toHaveValue('12');
  type('Número', 'S/N');
  expect(screen.getByLabelText('Número')).toHaveValue('');
  type('Preço', 'R$ 1.200,50x');
  expect(screen.getByLabelText('Preço')).toHaveValue('1.200,50');
  type('CEP', '490001234');
  expect(screen.getByLabelText('CEP')).toHaveValue('49000-123');
});
