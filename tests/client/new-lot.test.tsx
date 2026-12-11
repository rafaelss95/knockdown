import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption } from '#tests/client/controls.ts';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { apiClient, newGroupPath } from '#tests/support/api-client.ts';
import { testPorts } from '#tests/support/ports.ts';

const PRICE_IN_CENTS = 12_000_000;
const FLOOR_NUMBER = 3;
const TEXT_SUGGESTION_COUNT = 2;
const FULL_LISTING = [
  'Apartamento no 4º andar, 2 banheiros, 1 vaga, área total: 60,00 m²',
  'Lance mínimo: R$ 82.000,00 - Leilão extrajudicial',
  'Endereço: Rua das Flores, 10',
  'Bairro: Jabotiana',
].join('\n');
const LISTING =
  'Casa com 2 quartos e 44,25 m² de área privativa. Valor de Avaliação: R$ 150.000,00. Cidade: Aracaju/SE';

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
  type('Preço mínimo da 1ª praça', '120.000,00');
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
  type('Preço mínimo da 1ª praça', 'R$ 1.200,50x');
  expect(screen.getByLabelText('Preço mínimo da 1ª praça')).toHaveValue('1.200,50');
  type('CEP', '490001234');
  expect(screen.getByLabelText('CEP')).toHaveValue('49000-123');
});

test('reads the link, suggests values with their source, and fills what is accepted', async () => {
  const pages = {
    text: vi.fn<(link: string) => Promise<string | null>>(async (link: string) =>
      link.includes('falha') ? null : LISTING,
    ),
  };
  const worker = serveLocalWorker({ ...testPorts(), listingPages: pages });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  openApplication(`/groups/${groupId}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  type('Link', 'https://www.lancese.com.br/item/59530/detalhes');
  await expect(screen.findByText(/Link lido com sucesso/u)).resolves.toBeVisible();
  expect(pages.text).toHaveBeenCalledWith('https://www.lancese.com.br/item/59530/detalhes');
  const suggestions = screen.getByText(/^Sugestões do link/u).nextElementSibling as HTMLElement;
  expect(suggestions).toHaveTextContent('Quartos: 2');
  expect(suggestions).toHaveTextContent('de onde veio: link de origem, "2 quartos"');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  for (const label of [
    'Quartos: 2',
    'Avaliação',
    'Área privativa',
    'Cidade',
    'Estado',
    'Tipo de imóvel',
  ]) {
    const row = within(suggestions)
      .getByText(new RegExp(`^${label}`, 'u'))
      .closest('li');
    fireEvent.click(within(row ?? suggestions).getByRole('button', { name: 'Aceitar' }));
  }
  expect(screen.getByLabelText('Quartos')).toHaveValue('2');
  expect(screen.getByLabelText('Avaliação')).toHaveValue('150000,00');
  expect(screen.getByLabelText('Área privativa (m²)')).toHaveValue('44,25');
  expect(screen.getByLabelText('Estado')).toHaveTextContent('Sergipe');
  expect(screen.getByLabelText('Tipo de imóvel')).toHaveTextContent('Casa');
  expect(within(suggestions).queryByText(/^Quartos/u)).toBeNull();
  type('Link', 'https://example.test/falha');
  await expect(screen.findByText(/Não foi possível ler o link/u)).resolves.toBeVisible();
  type('Se o link não abrir, cole aqui o texto do anúncio ou do edital', 'Página sem nada');
  fireEvent.click(screen.getByRole('button', { name: 'Ler o texto' }));
  await expect(screen.findByText(/não encontramos valores/u)).resolves.toBeVisible();
  type('Se o link não abrir, cole aqui o texto do anúncio ou do edital', 'Casa com 3 banheiros');
  fireEvent.click(screen.getByRole('button', { name: 'Ler o texto' }));
  await expect(screen.findByText(/^Sugestões do texto \(2\)/u)).resolves.toBeVisible();
  expect(screen.getAllByText(/texto colado/u)).toHaveLength(TEXT_SUGGESTION_COUNT);
});

test('fills every kind of value the reader can suggest', async () => {
  const pages = {
    text: vi.fn<(link: string) => Promise<string | null>>(async () => FULL_LISTING),
  };
  const worker = serveLocalWorker({ ...testPorts(), listingPages: pages });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`${groupPath.replace('/api', '')}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  type('Link', 'https://leiloes.example.test/lote/7');
  const title = await screen.findByText(/^Sugestões do link/u);
  const suggestions = title.nextElementSibling as HTMLElement;
  expect(suggestions).toHaveTextContent('Andar: 4º andar');
  expect(suggestions).toHaveTextContent('Modalidade de venda: Leilão extrajudicial');
  expect(suggestions).toHaveTextContent('Preço mínimo da 1ª praça: R$ 82.000,00');
  expect(suggestions).toHaveTextContent('Área total: 60,00 m²');
  const acceptCount = within(suggestions).getAllByRole('button', { name: 'Aceitar' }).length;
  for (let index = 0; index < acceptCount; index += 1) {
    const [first] = within(suggestions).queryAllByRole('button', { name: 'Aceitar' });
    if (first != null) {
      fireEvent.click(first);
    }
  }
  expect(screen.queryByText(/^Sugestões do link/u)).toBeNull();
  expect(screen.getByLabelText('Logradouro')).toHaveValue('Rua das Flores, 10');
  expect(screen.getByLabelText('Bairro')).toHaveValue('Jabotiana');
  expect(screen.getByLabelText('Andar')).toHaveValue('4');
  expect(screen.getByLabelText('Banheiros')).toHaveValue('2');
  expect(screen.getByLabelText('Vagas de garagem')).toHaveValue('1');
  expect(screen.getByLabelText('Área total (m²)')).toHaveValue('60,00');
  expect(screen.getByLabelText('Preço mínimo da 1ª praça')).toHaveValue('82000,00');
  expect(screen.getByLabelText('Modalidade de venda')).toHaveTextContent('Leilão extrajudicial');
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('offline');
  });
  type('Link', 'https://leiloes.example.test/lote/8');
  await expect(screen.findByText(/Não foi possível ler o link/u)).resolves.toBeVisible();
});
