import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { createOpportunity } from '#source/application/opportunities';
import { signIn } from '#source/application/people';
import { copy, propertyKindLabel, saleTypeLabel } from '#source/client/copy';
import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, chooseSuggestion } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, newGroupPath } from '#tests/support/api-client';
import { sampleLot, testPorts } from '#tests/support/ports';

const PRICE_IN_CENTS = 12_000_000;
const FLOOR_NUMBER = 3;
const FULL_LISTING = [
  'Apartamento no 4º andar, 2 banheiros, 1 vaga, área total: 60,00 m²',
  'Lance mínimo: R$ 82.000,00 - Leilão extrajudicial',
  'Endereço: Rua das Flores, 10',
  'Bairro: Jasmim',
  'Matrícula: 12.345 do 1º Ofício',
  'Descrição: Apartamento com varanda e vista para o rio.',
].join('\n');
const LISTING =
  'Casa com 2 quartos e 44,25 m² de área privativa. Valor de Avaliação: R$ 150.000,00. Cidade: Cidade Exemplo/TO';

function type(label: string, value: string): void {
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
}

async function openManualEntry(path: string): Promise<void> {
  openApplication(path);
  await screen.findByRole('heading', { name: copy.addOpportunity });
  fireEvent.click(screen.getByRole('button', { name: copy.manualEntry }));
}

test('adds a lot by hand and opens it', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  openApplication(`/groups/${groupId}/opportunities/new`);
  await screen.findByRole('heading', { name: copy.addOpportunity });
  expect(screen.getByText(copy.addOpportunityHelp)).toBeVisible();
  expect(within(appBar()).getByRole('link', { name: copy.lots })).toHaveAttribute(
    'href',
    `/groups/${groupId}`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  expect(screen.queryByLabelText(copy.street)).toBeNull();
  expect(screen.getByRole('button', { name: copy.save })).toBeEnabled();
  type(copy.link, 'https://example.test/lote/1');
  fireEvent.click(screen.getByRole('button', { name: copy.manualEntry }));
  expect(screen.queryByLabelText(copy.link)).toBeNull();
  expect(screen.queryByRole('button', { name: copy.manualEntry })).toBeNull();
  type(copy.street, 'Rua Nova');
  type(copy.addressNumber, '9');
  fireEvent.submit(screen.getByLabelText(copy.street).closest('form') ?? document.body);
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Digite o estado com duas letras, como SE.',
  );
  await chooseOption(screen.getByLabelText(copy.state), 'Tocantins');
  type(copy.city, 'Cidade Exemplo');
  type('Preço mínimo da 1ª praça (R$)', '120.000,00');
  await chooseOption(screen.getByLabelText(copy.kind), propertyKindLabel(PropertyKind.LAND));
  fireEvent.click(screen.getByRole('button', { name: copy.save }));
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
  await screen.findByRole('heading', { name: copy.addOpportunity });
  expect(screen.queryByLabelText(copy.street)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.save }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Cole o link do lote ou escolha Registrar manualmente.',
  );
  expect(screen.queryByLabelText(copy.street)).toBeNull();
  expect(screen.getByRole('button', { name: copy.save })).toBeEnabled();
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
  type(copy.street, 'Rua da Garagem');
  type(copy.addressNumber, '1');
  await chooseOption(screen.getByLabelText(copy.state), 'Tocantins');
  type(copy.city, 'Cidade Exemplo');
  type('Preço mínimo da 1ª praça (R$)', '20.000,00');
  await chooseOption(
    screen.getByLabelText(copy.kind),
    propertyKindLabel(PropertyKind.PARKING_SPACE),
  );
  fireEvent.click(screen.getByRole('button', { name: copy.save }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /^Vaga\/box · /u }),
  ).resolves.toBeVisible();
  const [parking] = await worker.ports.opportunities.forGroup(groupId);
  expect(parking?.lot.kind).toBe(PropertyKind.PARKING_SPACE);
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
  type(copy.street, 'Rua Sem Nome');
  type(copy.addressNumber, '2');
  await chooseOption(screen.getByLabelText(copy.state), 'Tocantins');
  type(copy.city, 'Cidade Exemplo');
  type('Preço mínimo da 1ª praça (R$)', '30.000,00');
  await chooseOption(
    screen.getByLabelText(copy.kind),
    propertyKindLabel(PropertyKind.UNIDENTIFIED),
  );
  fireEvent.click(screen.getByRole('button', { name: copy.save }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /^Não identificado · /u }),
  ).resolves.toBeVisible();
});

test('suggests the neighborhoods the group already knows in the chosen city', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  const owner = await signIn(worker.ports, 'owner@example.test');
  const city = 'Cidade Vizinha';
  await createOpportunity(
    worker.ports,
    owner,
    groupId,
    sampleLot({ city, neighborhood: 'Taiçoca de Fora' }),
    { noticeLink: '', propertyRecordLink: '' },
  );
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
  type(copy.street, 'Rua Nova');
  type(copy.addressNumber, '9');
  await chooseOption(screen.getByLabelText(copy.state), 'Tocantins');
  type(copy.city, city);
  type('Preço mínimo da 1ª praça (R$)', '90.000,00');
  await chooseOption(screen.getByLabelText(copy.kind), propertyKindLabel(PropertyKind.HOUSE));
  type(copy.neighborhood, 'taico');
  await chooseSuggestion(screen.getByLabelText(copy.neighborhood), 'Taiçoca de Fora');
  expect(screen.getByLabelText(copy.neighborhood)).toHaveValue('Taiçoca de Fora');
  fireEvent.click(screen.getByRole('button', { name: copy.save }));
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
      address: async () => ({
        city: 'Cidade Exemplo',
        neighborhood: '',
        state: 'TO',
        street: 'Rua Nova',
      }),
      cities: async () => ['Cidade Exemplo', 'Cidade Farol'],
    },
  });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
  expect(screen.getByLabelText(copy.city)).toBeDisabled();
  type(copy.neighborhood, 'Siqueira Campos');
  type(copy.postalCode, '4900');
  type(copy.postalCode, '49000-000');
  await waitFor(() => {
    expect(screen.getByLabelText(copy.street)).toHaveValue('Rua Nova');
  });
  expect(screen.getByLabelText(copy.street)).toBeDisabled();
  expect(screen.getByLabelText(copy.neighborhood)).toHaveValue('');
  expect(screen.getByLabelText(copy.neighborhood)).toBeEnabled();
  expect(screen.getByLabelText(copy.state)).toHaveTextContent('Tocantins');
  await waitFor(() => {
    expect(screen.getByLabelText(copy.city)).toHaveTextContent('Cidade Exemplo');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type(copy.neighborhood, 'Centro');
  type(copy.addressNumber, '9');
  type(copy.complement, 'Apto 302');
  type(copy.floor, '3');
  fireEvent.click(screen.getByRole('button', { name: copy.save }));
  await screen.findByRole('heading', { level: 1, name: /Rua Nova|Apartamento/u });
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunity?.lot.address).toBe('Rua Nova, 9, Apto 302 · CEP 49000-000');
  expect(opportunity?.lot.city).toBe('Cidade Exemplo');
  expect(opportunity?.lot.neighborhood).toBe('Centro');
  expect(opportunity?.lot.floorNumber).toBe(FLOOR_NUMBER);
});

test('clears the city and the neighborhood when the state changes and unlocks on a new CEP', async () => {
  const worker = serveLocalWorker({
    ...testPorts(),
    places: {
      address: async () => ({
        city: 'Cidade Exemplo',
        neighborhood: 'Centro',
        state: 'TO',
        street: 'Rua Nova',
      }),
      cities: async () => [],
    },
  });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  await openManualEntry(`${groupPath.replace('/api', '')}/opportunities/new`);
  type(copy.postalCode, '49000000');
  await waitFor(() => {
    expect(screen.getByLabelText(copy.neighborhood)).toBeDisabled();
  });
  type(copy.postalCode, '4900000');
  await waitFor(() => {
    expect(screen.getByLabelText(copy.neighborhood)).toBeEnabled();
  });
  expect(screen.getByLabelText(copy.neighborhood)).toHaveValue('Centro');
  await chooseOption(screen.getByLabelText(copy.state), 'Piauí');
  expect(screen.getByLabelText(copy.neighborhood)).toHaveValue('');
  expect(screen.getByLabelText(copy.city)).toHaveValue('');
  expect(screen.getByLabelText(copy.city)).toBeEnabled();
  await chooseOption(screen.getByLabelText(copy.kind), propertyKindLabel(PropertyKind.HOUSE));
  expect(screen.queryByLabelText(copy.floor)).toBeNull();
});

test('keeps only digits in number fields and shapes the CEP as it is typed', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  await openManualEntry(`${groupPath.replace('/api', '')}/opportunities/new`);
  type(copy.floor, '1a2º');
  expect(screen.getByLabelText(copy.floor)).toHaveValue('12');
  type(copy.floor, '123');
  expect(screen.getByLabelText(copy.floor)).toHaveValue('12');
  type(copy.addressNumber, 'S/N');
  expect(screen.getByLabelText(copy.addressNumber)).toHaveValue('');
  type('Preço mínimo da 1ª praça (R$)', 'R$ 1.200,50x');
  expect(screen.getByLabelText('Preço mínimo da 1ª praça (R$)')).toHaveValue('1.200,50');
  type(copy.postalCode, '490001234');
  expect(screen.getByLabelText(copy.postalCode)).toHaveValue('49000-123');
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
  await screen.findByRole('heading', { name: copy.addOpportunity });
  type(copy.link, 'https://example.test/falha');
  await expect(screen.findByText(/Não foi possível ler o link/u)).resolves.toBeVisible();
  expect(screen.queryByLabelText(copy.filterBedrooms)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.save }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Ainda não há dados lidos deste link. Cole o texto do anúncio ou escolha Registrar manualmente.',
  );
  type(copy.readingPasteLabel, 'Página sem nada');
  fireEvent.click(screen.getByRole('button', { name: copy.readText }));
  await expect(screen.findByText(/não encontramos valores/u)).resolves.toBeVisible();
  expect(screen.queryByLabelText(copy.filterBedrooms)).toBeNull();
  type(copy.link, 'https://www.lancese.com.br/item/59530/detalhes');
  await expect(
    screen.findByText(/^Preenchemos 6 campos com o que lemos no link/u),
  ).resolves.toBeVisible();
  expect(pages.text).toHaveBeenCalledWith('https://www.lancese.com.br/item/59530/detalhes');
  expect(screen.queryByRole('button', { name: copy.acceptInvitation })).toBeNull();
  expect(screen.queryByRole('button', { name: copy.manualEntry })).toBeNull();
  expect(screen.getByRole('button', { name: copy.save })).toBeEnabled();
  expect(screen.getByLabelText(copy.link)).toHaveValue(
    'https://www.lancese.com.br/item/59530/detalhes',
  );
  expect(screen.getByLabelText(copy.filterBedrooms)).toHaveValue('2');
  expect(screen.getByLabelText(copy.filterBedrooms)).toHaveAccessibleDescription(
    'Veio do link: "2 quartos"',
  );
  expect(screen.getByLabelText('Avaliação (R$)')).toHaveValue('150.000,00');
  expect(screen.getByLabelText(copy.privateAreaLabel)).toHaveValue('44,25');
  expect(screen.getByLabelText(copy.state)).toHaveTextContent('Tocantins');
  expect(screen.getByLabelText(copy.kind)).toHaveTextContent(propertyKindLabel(PropertyKind.HOUSE));
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type(copy.filterBedrooms, '3');
  expect(screen.getByLabelText(copy.filterBedrooms)).not.toHaveAccessibleDescription(
    /Veio do link/u,
  );
  type(copy.link, 'https://example.test/falha-de-novo');
  await expect(screen.findByText(/Não foi possível ler o link/u)).resolves.toBeVisible();
  expect(screen.getByLabelText(copy.filterBedrooms)).toHaveValue('3');
  type(copy.readingPasteLabel, 'Casa com 3 banheiros');
  fireEvent.click(screen.getByRole('button', { name: copy.readText }));
  await expect(
    screen.findByText(/^Preenchemos 2 campos com o que lemos no texto colado/u),
  ).resolves.toBeVisible();
  expect(screen.getByLabelText(copy.filterBathrooms)).toHaveValue('3');
  expect(screen.getByLabelText(copy.filterBathrooms)).toHaveAccessibleDescription(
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
  await screen.findByRole('heading', { name: copy.addOpportunity });
  type(copy.link, 'https://leiloes.example.test/lote/7');
  await expect(screen.findByText(/^Preenchemos 11 campos/u)).resolves.toBeVisible();
  expect(screen.getByLabelText(copy.street)).toHaveValue('Rua das Flores, 10');
  expect(screen.getByLabelText(copy.neighborhood)).toHaveValue('Jasmim');
  expect(screen.getByLabelText(copy.floor)).toHaveValue('4');
  expect(screen.getByLabelText(copy.filterBathrooms)).toHaveValue('2');
  expect(screen.getByLabelText(copy.garage)).toHaveValue('1');
  expect(screen.getByLabelText(copy.totalAreaLabel)).toHaveValue('60,00');
  expect(screen.getByLabelText('Preço mínimo da 1ª praça (R$)')).toHaveValue('82.000,00');
  expect(screen.getByLabelText(copy.saleType)).toHaveTextContent(
    saleTypeLabel(SaleType.EXTRAJUDICIAL),
  );
  expect(screen.getByLabelText(copy.recordNumberLabel)).toHaveValue('12.345 do 1º Ofício');
  expect(screen.getByLabelText(copy.description)).toHaveValue(
    'Apartamento com varanda e vista para o rio.',
  );
  await chooseOption(screen.getByLabelText(copy.state), 'Tocantins');
  expect(screen.getByLabelText(copy.neighborhood)).toHaveValue('');
  expect(screen.getByLabelText(copy.neighborhood)).not.toHaveAccessibleDescription(/Veio do link/u);
  fireEvent.click(screen.getByRole('button', { name: copy.save }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /^Apartamento · /u }),
  ).resolves.toBeVisible();
  expect(screen.getByText('12.345 do 1º Ofício')).toBeVisible();
  expect(screen.getByText('Apartamento com varanda e vista para o rio.')).toBeVisible();
});

test('says the link could not be read when the request fails', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`${groupPath.replace('/api', '')}/opportunities/new`);
  await screen.findByRole('heading', { name: copy.addOpportunity });
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('offline');
  });
  type(copy.link, 'https://leiloes.example.test/lote/8');
  await expect(screen.findByText(/Não foi possível ler o link/u)).resolves.toBeVisible();
  expect(screen.getByRole('button', { name: copy.manualEntry })).toBeVisible();
});
