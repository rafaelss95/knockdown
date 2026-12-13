import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { createOpportunity } from '#source/application/opportunities';
import { signIn } from '#source/application/people';
import { copy, problemTexts } from '#source/client/copy';
import { propertyKindLabel, saleTypeLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  addressWithPostalCode,
  filledFromReadingText,
  stateNameOf,
  suggestionSourceText,
} from '#source/client/texts/sentences';
import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  chooseSuggestion,
  containing,
  moneyLabel,
  startingWith,
} from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { workerGroup } from '#tests/client/worker-lots';
import { apiClient, newGroupPath } from '#tests/support/api-client';
import { sampleLot, testPorts } from '#tests/support/ports';

const PRICE_IN_CENTS = 12_000_000;
const EMPTY_QUOTE_LENGTH = 2;
const FIRST_STAGE_PRICE_LABEL = moneyLabel(screenCopy.auction.firstStagePrice);
const FULL_FIELD_COUNT = 11;
const KNOWN_NEIGHBORHOOD = 'Taiçoca de Fora';
const LINK_BEDROOMS_QUOTE = '2 quartos';
const LINK_FIELD_COUNT = 6;
const LINK_SOURCE_PREFIX = suggestionSourceText(screenCopy.reading.linkSourceName, '').slice(
  0,
  -EMPTY_QUOTE_LENGTH,
);
const PASTED_BATHROOMS_QUOTE = '3 banheiros';
const READ_ADDRESS = 'Rua das Flores, 10';
const READ_DESCRIPTION = 'Apartamento com varanda e vista para o rio.';
const READ_RECORD_NUMBER = '12.345 do 1º Ofício';
const TEXT_FIELD_COUNT = 2;
const FLOOR_NUMBER = 3;
const FAILING_LINK_MARK = 'falha';
const FOUND_CITY = 'Cidade Exemplo';
const FOUND_COMPLEMENT = 'Apto 302';
const FOUND_STREET = 'Rua Nova';
const FULL_LISTING = [
  'Apartamento no 4º andar, 2 banheiros, 1 vaga, área total: 60,00 m²',
  'Lance mínimo: R$ 82.000,00 - Leilão extrajudicial',
  `Endereço: ${READ_ADDRESS}`,
  'Bairro: Jasmim',
  `Matrícula: ${READ_RECORD_NUMBER}`,
  `Descrição: ${READ_DESCRIPTION}`,
].join('\n');
const LISTING = `Casa com ${LINK_BEDROOMS_QUOTE} e 44,25 m² de área privativa. Valor de Avaliação: R$ 150.000,00. Cidade: Cidade Exemplo/TO`;

function type(label: string, value: string): void {
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
}

async function openManualEntry(path: string): Promise<void> {
  openApplication(path);
  await screen.findByRole('heading', { name: copy.lot.add });
  fireEvent.click(screen.getByRole('button', { name: copy.import.manualEntry }));
}

test('adds a lot by hand and opens it', async () => {
  const { groupId, worker } = await workerGroup();
  openApplication(`/groups/${groupId}/opportunities/new`);
  await screen.findByRole('heading', { name: copy.lot.add });
  expect(screen.getByText(copy.lot.addHelp)).toBeVisible();
  expect(within(appBar()).getByRole('link', { name: copy.lot.title })).toHaveAttribute(
    'href',
    `/groups/${groupId}`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  expect(screen.queryByLabelText(screenCopy.address.street)).toBeNull();
  expect(screen.getByRole('button', { name: copy.action.save })).toBeEnabled();
  type(copy.lot.link, 'https://example.test/lote/1');
  fireEvent.click(screen.getByRole('button', { name: copy.import.manualEntry }));
  expect(screen.queryByLabelText(copy.lot.link)).toBeNull();
  expect(screen.queryByRole('button', { name: copy.import.manualEntry })).toBeNull();
  type(screenCopy.address.street, 'Rua Nova');
  type(screenCopy.address.number, '9');
  fireEvent.submit(
    screen.getByLabelText(screenCopy.address.street).closest('form') ?? document.body,
  );
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(problemTexts.state ?? '');
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('TO'));
  type(screenCopy.address.city, 'Cidade Exemplo');
  type(FIRST_STAGE_PRICE_LABEL, '120.000,00');
  await chooseOption(
    screen.getByLabelText(screenCopy.property.kind),
    propertyKindLabel(PropertyKind.LAND),
  );
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', {
      level: 1,
      name: startingWith(`${propertyKindLabel(PropertyKind.LAND)} · `),
    }),
  ).resolves.toBeVisible();
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/opportunities/${opportunity?.id ?? ''}`);
  });
  expect(opportunity?.lot.priceInCents).toBe(PRICE_IN_CENTS);
  expect(opportunity?.lot.link).toBe('');
});

test('asks for the link when save is pressed before the lot has data', async () => {
  const { groupPath, worker } = await workerGroup();
  openApplication(`${groupPath.replace('/api', '')}/opportunities/new`);
  await screen.findByRole('heading', { name: copy.lot.add });
  expect(screen.queryByLabelText(screenCopy.address.street)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    problemTexts['link-missing'] ?? '',
  );
  expect(screen.queryByLabelText(screenCopy.address.street)).toBeNull();
  expect(screen.getByRole('button', { name: copy.action.save })).toBeEnabled();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  await expect(
    worker.ports.opportunities.forGroup(groupPath.replace('/api/groups/', '')),
  ).resolves.toEqual([]);
});

test('registers a parking space and a lot whose kind is not identified', async () => {
  const { groupId, worker } = await workerGroup();
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
  type(screenCopy.address.street, 'Rua da Garagem');
  type(screenCopy.address.number, '1');
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('TO'));
  type(screenCopy.address.city, 'Cidade Exemplo');
  type(FIRST_STAGE_PRICE_LABEL, '20.000,00');
  await chooseOption(
    screen.getByLabelText(screenCopy.property.kind),
    propertyKindLabel(PropertyKind.PARKING_SPACE),
  );
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', {
      level: 1,
      name: startingWith(`${propertyKindLabel(PropertyKind.PARKING_SPACE)} · `),
    }),
  ).resolves.toBeVisible();
  const [parking] = await worker.ports.opportunities.forGroup(groupId);
  expect(parking?.lot.kind).toBe(PropertyKind.PARKING_SPACE);
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
  type(screenCopy.address.street, 'Rua Sem Nome');
  type(screenCopy.address.number, '2');
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('TO'));
  type(screenCopy.address.city, 'Cidade Exemplo');
  type(FIRST_STAGE_PRICE_LABEL, '30.000,00');
  await chooseOption(
    screen.getByLabelText(screenCopy.property.kind),
    propertyKindLabel(PropertyKind.UNIDENTIFIED),
  );
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', {
      level: 1,
      name: startingWith(`${propertyKindLabel(PropertyKind.UNIDENTIFIED)} · `),
    }),
  ).resolves.toBeVisible();
});

test('suggests the neighborhoods the group already knows in the chosen city', async () => {
  const { groupId, worker } = await workerGroup();
  const owner = await signIn(worker.ports, 'owner@example.test');
  const city = 'Cidade Vizinha';
  await createOpportunity(
    worker.ports,
    owner,
    groupId,
    sampleLot({ city, neighborhood: KNOWN_NEIGHBORHOOD }),
    { noticeLink: '', propertyRecordLink: '' },
  );
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
  type(screenCopy.address.street, 'Rua Nova');
  type(screenCopy.address.number, '9');
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('TO'));
  type(screenCopy.address.city, city);
  type(FIRST_STAGE_PRICE_LABEL, '90.000,00');
  await chooseOption(
    screen.getByLabelText(screenCopy.property.kind),
    propertyKindLabel(PropertyKind.HOUSE),
  );
  type(screenCopy.address.neighborhood, 'taico');
  await chooseSuggestion(
    screen.getByLabelText(screenCopy.address.neighborhood),
    KNOWN_NEIGHBORHOOD,
  );
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toHaveValue(KNOWN_NEIGHBORHOOD);
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', {
      level: 1,
      name: startingWith(`${propertyKindLabel(PropertyKind.HOUSE)} · `),
    }),
  ).resolves.toBeVisible();
  const opportunities = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunities.map((opportunity) => opportunity.lot.neighborhood).toSorted()).toEqual([
    KNOWN_NEIGHBORHOOD,
    KNOWN_NEIGHBORHOOD,
  ]);
});

test('fills the address from the postal code and locks what it brought', async () => {
  const worker = serveLocalWorker({
    ...testPorts(),
    places: {
      address: async () => ({
        city: FOUND_CITY,
        neighborhood: '',
        state: 'TO',
        street: FOUND_STREET,
      }),
      cities: async () => [FOUND_CITY, 'Cidade Farol'],
    },
  });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  await openManualEntry(`/groups/${groupId}/opportunities/new`);
  expect(screen.getByLabelText(screenCopy.address.city)).toBeDisabled();
  type(screenCopy.address.neighborhood, 'Siqueira Campos');
  type(screenCopy.address.postalCode, '4900');
  type(screenCopy.address.postalCode, '49000-000');
  await waitFor(() => {
    expect(screen.getByLabelText(screenCopy.address.street)).toHaveValue(FOUND_STREET);
  });
  expect(screen.getByLabelText(screenCopy.address.street)).toBeDisabled();
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toHaveValue('');
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toBeEnabled();
  expect(screen.getByLabelText(screenCopy.address.state)).toHaveTextContent(stateNameOf('TO'));
  await waitFor(() => {
    expect(screen.getByLabelText(screenCopy.address.city)).toHaveTextContent(FOUND_CITY);
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type(screenCopy.address.neighborhood, 'Centro');
  type(screenCopy.address.number, '9');
  type(screenCopy.address.complement, FOUND_COMPLEMENT);
  type(screenCopy.property.floor, '3');
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await screen.findByRole('heading', {
    level: 1,
    name: startingWith(propertyKindLabel(PropertyKind.APARTMENT)),
  });
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunity?.lot.address).toBe(
    addressWithPostalCode(`${FOUND_STREET}, 9, ${FOUND_COMPLEMENT}`, '49000-000'),
  );
  expect(opportunity?.lot.city).toBe(FOUND_CITY);
  expect(opportunity?.lot.neighborhood).toBe('Centro');
  expect(opportunity?.lot.floorNumber).toBe(FLOOR_NUMBER);
});

test('clears the city and the neighborhood when the state changes and unlocks on a new postal code', async () => {
  const worker = serveLocalWorker({
    ...testPorts(),
    places: {
      address: async () => ({
        city: FOUND_CITY,
        neighborhood: 'Centro',
        state: 'TO',
        street: FOUND_STREET,
      }),
      cities: async () => [],
    },
  });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  await openManualEntry(`${groupPath.replace('/api', '')}/opportunities/new`);
  type(screenCopy.address.postalCode, '49000000');
  await waitFor(() => {
    expect(screen.getByLabelText(screenCopy.address.neighborhood)).toBeDisabled();
  });
  type(screenCopy.address.postalCode, '4900000');
  await waitFor(() => {
    expect(screen.getByLabelText(screenCopy.address.neighborhood)).toBeEnabled();
  });
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toHaveValue('Centro');
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('PI'));
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toHaveValue('');
  expect(screen.getByLabelText(screenCopy.address.city)).toHaveValue('');
  expect(screen.getByLabelText(screenCopy.address.city)).toBeEnabled();
  await chooseOption(
    screen.getByLabelText(screenCopy.property.kind),
    propertyKindLabel(PropertyKind.HOUSE),
  );
  expect(screen.queryByLabelText(screenCopy.property.floor)).toBeNull();
});

test('keeps only digits in number fields and shapes the postal code as it is typed', async () => {
  const { groupPath } = await workerGroup();
  await openManualEntry(`${groupPath.replace('/api', '')}/opportunities/new`);
  type(screenCopy.property.floor, '1a2º');
  expect(screen.getByLabelText(screenCopy.property.floor)).toHaveValue('12');
  type(screenCopy.property.floor, '123');
  expect(screen.getByLabelText(screenCopy.property.floor)).toHaveValue('12');
  type(screenCopy.address.number, 'S/N');
  expect(screen.getByLabelText(screenCopy.address.number)).toHaveValue('');
  type(FIRST_STAGE_PRICE_LABEL, 'R$ 1.200,50x');
  expect(screen.getByLabelText(FIRST_STAGE_PRICE_LABEL)).toHaveValue('1.200,50');
  type(screenCopy.address.postalCode, '490001234');
  expect(screen.getByLabelText(screenCopy.address.postalCode)).toHaveValue('49000-123');
});

test('reads the link, fills the form, and shows where each value came from', async () => {
  const pages = {
    text: vi.fn<(link: string) => Promise<string | null>>(async (link: string) =>
      link.includes(FAILING_LINK_MARK) ? null : LISTING,
    ),
  };
  const worker = serveLocalWorker({ ...testPorts(), listingPages: pages });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  openApplication(`/groups/${groupId}/opportunities/new`);
  await screen.findByRole('heading', { name: copy.lot.add });
  type(copy.lot.link, `https://example.test/${FAILING_LINK_MARK}`);
  await expect(screen.findByText(screenCopy.reading.failed)).resolves.toBeVisible();
  expect(screen.queryByLabelText(screenCopy.filter.bedrooms)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    problemTexts['link-unread'] ?? '',
  );
  type(screenCopy.reading.pasteLabel, 'Página sem nada');
  fireEvent.click(screen.getByRole('button', { name: screenCopy.reading.readText }));
  await expect(screen.findByText(screenCopy.reading.empty)).resolves.toBeVisible();
  expect(screen.queryByLabelText(screenCopy.filter.bedrooms)).toBeNull();
  type(copy.lot.link, 'https://www.lancese.com.br/item/59530/detalhes');
  await expect(
    screen.findByText(filledFromReadingText(LINK_FIELD_COUNT, screenCopy.reading.linkSourceName)),
  ).resolves.toBeVisible();
  expect(pages.text).toHaveBeenCalledWith('https://www.lancese.com.br/item/59530/detalhes');
  expect(screen.queryByRole('button', { name: screenCopy.invitation.accept })).toBeNull();
  expect(screen.queryByRole('button', { name: copy.import.manualEntry })).toBeNull();
  expect(screen.getByRole('button', { name: copy.action.save })).toBeEnabled();
  expect(screen.getByLabelText(copy.lot.link)).toHaveValue(
    'https://www.lancese.com.br/item/59530/detalhes',
  );
  expect(screen.getByLabelText(screenCopy.filter.bedrooms)).toHaveValue('2');
  expect(screen.getByLabelText(screenCopy.filter.bedrooms)).toHaveAccessibleDescription(
    suggestionSourceText(screenCopy.reading.linkSourceName, LINK_BEDROOMS_QUOTE),
  );
  expect(screen.getByLabelText(moneyLabel(copy.lot.appraisal))).toHaveValue('150.000,00');
  expect(screen.getByLabelText(screenCopy.property.privateArea)).toHaveValue('44,25');
  expect(screen.getByLabelText(screenCopy.address.state)).toHaveTextContent(stateNameOf('TO'));
  expect(screen.getByLabelText(screenCopy.property.kind)).toHaveTextContent(
    propertyKindLabel(PropertyKind.HOUSE),
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type(screenCopy.filter.bedrooms, '3');
  expect(screen.getByLabelText(screenCopy.filter.bedrooms)).not.toHaveAccessibleDescription(
    containing(LINK_SOURCE_PREFIX),
  );
  type(copy.lot.link, `https://example.test/${FAILING_LINK_MARK}-de-novo`);
  await expect(screen.findByText(screenCopy.reading.failed)).resolves.toBeVisible();
  expect(screen.getByLabelText(screenCopy.filter.bedrooms)).toHaveValue('3');
  type(screenCopy.reading.pasteLabel, `Casa com ${PASTED_BATHROOMS_QUOTE}`);
  fireEvent.click(screen.getByRole('button', { name: screenCopy.reading.readText }));
  await expect(
    screen.findByText(filledFromReadingText(TEXT_FIELD_COUNT, screenCopy.reading.textSourceName)),
  ).resolves.toBeVisible();
  expect(screen.getByLabelText(screenCopy.filter.bathrooms)).toHaveValue('3');
  expect(screen.getByLabelText(screenCopy.filter.bathrooms)).toHaveAccessibleDescription(
    suggestionSourceText(screenCopy.reading.textSourceName, PASTED_BATHROOMS_QUOTE),
  );
  expect(screen.getByLabelText(moneyLabel(copy.lot.appraisal))).toHaveAccessibleDescription(
    startingWith(LINK_SOURCE_PREFIX),
  );
});

test('fills every kind of value the reader finds and saves them with the lot', async () => {
  const pages = { text: vi.fn<(link: string) => Promise<string | null>>(async () => FULL_LISTING) };
  const worker = serveLocalWorker({ ...testPorts(), listingPages: pages });
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`${groupPath.replace('/api', '')}/opportunities/new`);
  await screen.findByRole('heading', { name: copy.lot.add });
  type(copy.lot.link, 'https://leiloes.example.test/lote/7');
  await expect(
    screen.findByText(filledFromReadingText(FULL_FIELD_COUNT, screenCopy.reading.linkSourceName)),
  ).resolves.toBeVisible();
  expect(screen.getByLabelText(screenCopy.address.street)).toHaveValue(READ_ADDRESS);
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toHaveValue('Jasmim');
  expect(screen.getByLabelText(screenCopy.property.floor)).toHaveValue('4');
  expect(screen.getByLabelText(screenCopy.filter.bathrooms)).toHaveValue('2');
  expect(screen.getByLabelText(screenCopy.property.garage)).toHaveValue('1');
  expect(screen.getByLabelText(screenCopy.property.totalArea)).toHaveValue('60,00');
  expect(screen.getByLabelText(FIRST_STAGE_PRICE_LABEL)).toHaveValue('82.000,00');
  expect(screen.getByLabelText(screenCopy.saleTerms.type)).toHaveTextContent(
    saleTypeLabel(SaleType.EXTRAJUDICIAL),
  );
  expect(screen.getByLabelText(screenCopy.reading.recordNumberLabel)).toHaveValue(
    READ_RECORD_NUMBER,
  );
  expect(screen.getByLabelText(copy.common.description)).toHaveValue(READ_DESCRIPTION);
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('TO'));
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toHaveValue('');
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).not.toHaveAccessibleDescription(
    containing(LINK_SOURCE_PREFIX),
  );
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', {
      level: 1,
      name: startingWith(`${propertyKindLabel(PropertyKind.APARTMENT)} · `),
    }),
  ).resolves.toBeVisible();
  expect(screen.getByText(READ_RECORD_NUMBER)).toBeVisible();
  expect(screen.getByText(READ_DESCRIPTION)).toBeVisible();
});

test('says the link could not be read when the request fails', async () => {
  const { groupPath } = await workerGroup();
  openApplication(`${groupPath.replace('/api', '')}/opportunities/new`);
  await screen.findByRole('heading', { name: copy.lot.add });
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('offline');
  });
  type(copy.lot.link, 'https://leiloes.example.test/lote/8');
  await expect(screen.findByText(screenCopy.reading.failed)).resolves.toBeVisible();
  expect(screen.getByRole('button', { name: copy.import.manualEntry })).toBeVisible();
});
