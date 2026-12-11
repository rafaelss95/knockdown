import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { createOpportunity } from '#source/application/opportunities.ts';
import { signIn } from '#source/application/people.ts';
import { PropertyKind } from '#source/domain/lot.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption, chooseSuggestion } from '#tests/client/controls.ts';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { apiClient, newGroupPath } from '#tests/support/api-client.ts';
import { sampleLot, testPorts } from '#tests/support/ports.ts';

const PRICE_IN_CENTS = 12_000_000;
const FLOOR_NUMBER = 3;
const FULL_LISTING = [
  'Apartamento no 4º andar, 2 banheiros, 1 vaga, área total: 60,00 m²',
  'Lance mínimo: R$ 82.000,00 - Leilão extrajudicial',
  'Endereço: Rua das Flores, 10',
  'Bairro: Jabotiana',
  'Matrícula: 16.357 do 5º Ofício',
  'Descrição: Apartamento com varanda e vista para o rio.',
].join('\n');
const LISTING =
  'Casa com 2 quartos e 44,25 m² de área privativa. Valor de Avaliação: R$ 150.000,00. Cidade: Aracaju/SE';

function type(label: string, value: string): void {
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
}

async function openManualEntry(path: string): Promise<void> {
  openApplication(path);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  fireEvent.click(screen.getByRole('button', { name: 'Registrar manualmente' }));
}

test('adds a lot by hand and opens it', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  openApplication(`/groups/${groupId}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  expect(
    screen.getByText(
      'Use quando o lote não vem da lista da CAIXA. Um lote sem link da fonte fica com a tarefa de adicionar o link até alguém informar a fonte.',
    ),
  ).toBeVisible();
  expect(within(appBar()).getByRole('link', { name: 'Lotes' })).toHaveAttribute(
    'href',
    `/groups/${groupId}`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  expect(screen.queryByLabelText('Logradouro')).toBeNull();
  expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  type('Link', 'https://example.test/lote/1');
  fireEvent.click(screen.getByRole('button', { name: 'Registrar manualmente' }));
  expect(screen.queryByLabelText('Link')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Registrar manualmente' })).toBeNull();
  type('Logradouro', 'Rua Nova');
  type('Número', '9');
  fireEvent.submit(screen.getByLabelText('Logradouro').closest('form') ?? document.body);
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Digite o estado com duas letras, como SE.',
  );
  await chooseOption(screen.getByLabelText('Estado'), 'Sergipe');
  type('Cidade', 'Aracaju');
  type('Preço mínimo da 1ª praça (R$)', '120.000,00');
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
  expect(opportunity?.lot.link).toBe('');
});

test('asks for the link when Salvar is pressed before the lot has data', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`${groupPath.replace('/api', '')}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  expect(screen.queryByLabelText('Logradouro')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Cole o link do lote ou escolha Registrar manualmente.',
  );
  expect(screen.queryByLabelText('Logradouro')).toBeNull();
  expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  await expect(
    worker.ports.opportunities.forGroup(groupPath.replace('/api/groups/', '')),
  ).resolves.toEqual([]);
});

test('registers a parking space and a lot whose kind is not identified', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
  type('Logradouro', 'Rua da Garagem');
  type('Número', '1');
  await chooseOption(screen.getByLabelText('Estado'), 'Sergipe');
  type('Cidade', 'Aracaju');
  type('Preço mínimo da 1ª praça (R$)', '20.000,00');
  await chooseOption(screen.getByLabelText('Tipo de imóvel'), 'Vaga/box');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /^Vaga\/box · /u }),
  ).resolves.toBeVisible();
  const [parking] = await worker.ports.opportunities.forGroup(groupId);
  expect(parking?.lot.kind).toBe(PropertyKind.PARKING_SPACE);
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
  type('Logradouro', 'Rua Sem Nome');
  type('Número', '2');
  await chooseOption(screen.getByLabelText('Estado'), 'Sergipe');
  type('Cidade', 'Aracaju');
  type('Preço mínimo da 1ª praça (R$)', '30.000,00');
  await chooseOption(screen.getByLabelText('Tipo de imóvel'), 'Não identificado');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /^Não identificado · /u }),
  ).resolves.toBeVisible();
});

test('suggests the neighborhoods the group already knows in the chosen city', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  const owner = await signIn(worker.ports, 'owner@example.test');
  const city = 'Nossa Senhora do Socorro';
  await createOpportunity(
    worker.ports,
    owner,
    groupId,
    sampleLot({ city, neighborhood: 'Taiçoca de Fora' }),
    { noticeLink: '', propertyRecordLink: '' },
  );
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
  type('Logradouro', 'Rua Nova');
  type('Número', '9');
  await chooseOption(screen.getByLabelText('Estado'), 'Sergipe');
  type('Cidade', city);
  type('Preço mínimo da 1ª praça (R$)', '90.000,00');
  await chooseOption(screen.getByLabelText('Tipo de imóvel'), 'Casa');
  type('Bairro', 'taico');
  await chooseSuggestion(screen.getByLabelText('Bairro'), 'Taiçoca de Fora');
  expect(screen.getByLabelText('Bairro')).toHaveValue('Taiçoca de Fora');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /^Casa · /u }),
  ).resolves.toBeVisible();
  const opportunities = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunities.map((opportunity) => opportunity.lot.neighborhood).toSorted()).toEqual([
    'Taiçoca de Fora',
    'Taiçoca de Fora',
  ]);
});

test('fills the address from the CEP and locks what it brought', async () => {
  const worker = serveLocalWorker({
    ...testPorts(),
    places: {
      address: async () => ({ city: 'Aracaju', neighborhood: '', state: 'SE', street: 'Rua Nova' }),
      cities: async () => ['Aracaju', 'Lagarto'],
    },
  });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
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
  expect(opportunity?.lot.neighborhood).toBe('Centro');
  expect(opportunity?.lot.floorNumber).toBe(FLOOR_NUMBER);
});

test('clears the city and the neighborhood when the state changes and unlocks on a new CEP', async () => {
  const worker = serveLocalWorker({
    ...testPorts(),
    places: {
      address: async () => ({
        city: 'Aracaju',
        neighborhood: 'Centro',
        state: 'SE',
        street: 'Rua Nova',
      }),
      cities: async () => [],
    },
  });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  await openManualEntry(`${groupPath.replace('/api', '')}/opportunities/new`);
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
  await openManualEntry(`${groupPath.replace('/api', '')}/opportunities/new`);
  type('Andar', '1a2º');
  expect(screen.getByLabelText('Andar')).toHaveValue('12');
  type('Andar', '123');
  expect(screen.getByLabelText('Andar')).toHaveValue('12');
  type('Número', 'S/N');
  expect(screen.getByLabelText('Número')).toHaveValue('');
  type('Preço mínimo da 1ª praça (R$)', 'R$ 1.200,50x');
  expect(screen.getByLabelText('Preço mínimo da 1ª praça (R$)')).toHaveValue('1.200,50');
  type('CEP', '490001234');
  expect(screen.getByLabelText('CEP')).toHaveValue('49000-123');
});

test('reads the link, fills the form, and shows where each value came from', async () => {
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
  type('Link', 'https://example.test/falha');
  await expect(screen.findByText(/Não foi possível ler o link/u)).resolves.toBeVisible();
  expect(screen.queryByLabelText('Quartos')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Ainda não há dados lidos deste link. Cole o texto do anúncio ou escolha Registrar manualmente.',
  );
  type('Se o link não abrir, cole aqui o texto do anúncio ou do edital', 'Página sem nada');
  fireEvent.click(screen.getByRole('button', { name: 'Ler o texto' }));
  await expect(screen.findByText(/não encontramos valores/u)).resolves.toBeVisible();
  expect(screen.queryByLabelText('Quartos')).toBeNull();
  type('Link', 'https://www.lancese.com.br/item/59530/detalhes');
  await expect(
    screen.findByText(/^Preenchemos 6 campos com o que lemos no link/u),
  ).resolves.toBeVisible();
  expect(pages.text).toHaveBeenCalledWith('https://www.lancese.com.br/item/59530/detalhes');
  expect(screen.queryByRole('button', { name: 'Aceitar' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Registrar manualmente' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  expect(screen.getByLabelText('Link')).toHaveValue(
    'https://www.lancese.com.br/item/59530/detalhes',
  );
  expect(screen.getByLabelText('Quartos')).toHaveValue('2');
  expect(screen.getByLabelText('Quartos')).toHaveAccessibleDescription('Veio do link: "2 quartos"');
  expect(screen.getByLabelText('Avaliação (R$)')).toHaveValue('150.000,00');
  expect(screen.getByLabelText('Área privativa (m²)')).toHaveValue('44,25');
  expect(screen.getByLabelText('Estado')).toHaveTextContent('Sergipe');
  expect(screen.getByLabelText('Tipo de imóvel')).toHaveTextContent('Casa');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type('Quartos', '3');
  expect(screen.getByLabelText('Quartos')).not.toHaveAccessibleDescription(/Veio do link/u);
  type('Link', 'https://example.test/falha-de-novo');
  await expect(screen.findByText(/Não foi possível ler o link/u)).resolves.toBeVisible();
  expect(screen.getByLabelText('Quartos')).toHaveValue('3');
  type('Se o link não abrir, cole aqui o texto do anúncio ou do edital', 'Casa com 3 banheiros');
  fireEvent.click(screen.getByRole('button', { name: 'Ler o texto' }));
  await expect(
    screen.findByText(/^Preenchemos 2 campos com o que lemos no texto colado/u),
  ).resolves.toBeVisible();
  expect(screen.getByLabelText('Banheiros')).toHaveValue('3');
  expect(screen.getByLabelText('Banheiros')).toHaveAccessibleDescription(
    'Veio do texto colado: "3 banheiros"',
  );
  expect(screen.getByLabelText('Avaliação (R$)')).toHaveAccessibleDescription(/^Veio do link/u);
});

test('fills every kind of value the reader finds and saves them with the lot', async () => {
  const pages = {
    text: vi.fn<(link: string) => Promise<string | null>>(async () => FULL_LISTING),
  };
  const worker = serveLocalWorker({ ...testPorts(), listingPages: pages });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`${groupPath.replace('/api', '')}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  type('Link', 'https://leiloes.example.test/lote/7');
  await expect(screen.findByText(/^Preenchemos 11 campos/u)).resolves.toBeVisible();
  expect(screen.getByLabelText('Logradouro')).toHaveValue('Rua das Flores, 10');
  expect(screen.getByLabelText('Bairro')).toHaveValue('Jabotiana');
  expect(screen.getByLabelText('Andar')).toHaveValue('4');
  expect(screen.getByLabelText('Banheiros')).toHaveValue('2');
  expect(screen.getByLabelText('Vagas de garagem')).toHaveValue('1');
  expect(screen.getByLabelText('Área total (m²)')).toHaveValue('60,00');
  expect(screen.getByLabelText('Preço mínimo da 1ª praça (R$)')).toHaveValue('82.000,00');
  expect(screen.getByLabelText('Modalidade de venda')).toHaveTextContent('Leilão extrajudicial');
  expect(screen.getByLabelText('Matrícula')).toHaveValue('16.357 do 5º Ofício');
  expect(screen.getByLabelText('Descrição')).toHaveValue(
    'Apartamento com varanda e vista para o rio.',
  );
  await chooseOption(screen.getByLabelText('Estado'), 'Sergipe');
  expect(screen.getByLabelText('Bairro')).toHaveValue('');
  expect(screen.getByLabelText('Bairro')).not.toHaveAccessibleDescription(/Veio do link/u);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /^Apartamento · /u }),
  ).resolves.toBeVisible();
  expect(screen.getByText('16.357 do 5º Ofício')).toBeVisible();
  expect(screen.getByText('Apartamento com varanda e vista para o rio.')).toBeVisible();
});

test('says the link could not be read when the request fails', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`${groupPath.replace('/api', '')}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote' });
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('offline');
  });
  type('Link', 'https://leiloes.example.test/lote/8');
  await expect(screen.findByText(/Não foi possível ler o link/u)).resolves.toBeVisible();
  expect(screen.getByRole('button', { name: 'Registrar manualmente' })).toBeVisible();
});
