import type { Mock } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { propertyKindLabel, saleTypeLabel } from '#source/client/texts/lot-labels';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  filledFromReadingText,
  stateNameOf,
  suggestionSourceText,
} from '#source/client/texts/sentences';
import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  containing,
  moneyLabel,
  startingWith,
  typeInto,
} from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { workerGroup } from '#tests/client/worker-lots';
import { testPorts } from '#tests/support/ports';
import { required } from '#tests/support/required';

const EMPTY_QUOTE_LENGTH = 2;
const FIRST_STAGE_PRICE_LABEL = moneyLabel(screenCopy.auction.firstStagePrice);
const FULL_FIELD_COUNT = 11;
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
const FAILING_LINK_MARK = 'falha';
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
  typeInto(screen.getByLabelText(label), value);
}

async function openedWithListings(): Promise<ListingPagesMock> {
  const pages = {
    text: vi.fn<(link: string) => Promise<string | null>>((link: string) =>
      Promise.resolve(listingAt(link)),
    ),
  };
  const { groupId } = await workerGroup({ ...testPorts(), listingPages: pages });
  openApplication(`/groups/${groupId}?dialog=new-lot`);
  await screen.findByLabelText(copy.lot.link);
  return pages;
}

test('asks for the text of a link it cannot read', async () => {
  await openedWithListings();
  type(copy.lot.link, `https://example.test/${FAILING_LINK_MARK}`);
  await expect(screen.findByText(screenCopy.reading.failed)).resolves.toBeVisible();
  expect(screen.queryByLabelText(screenCopy.filter.bedrooms)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['link-unread']),
  );
  type(screenCopy.reading.pasteLabel, 'Página sem nada');
  fireEvent.click(screen.getByRole('button', { name: screenCopy.reading.readText }));
  await expect(screen.findByText(screenCopy.reading.empty)).resolves.toBeVisible();
  expect(screen.queryByLabelText(screenCopy.filter.bedrooms)).toBeNull();
});

test('reads the link, fills the form, and shows where each value came from', async () => {
  const pages = await openedWithListings();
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
  const houseLabel = propertyKindLabel(PropertyKind.HOUSE);
  expect(screen.getByLabelText(screenCopy.property.kind)).toHaveTextContent(houseLabel);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('keeps a typed value over the next reading and adds what the pasted text says', async () => {
  await openedWithListings();
  type(copy.lot.link, 'https://www.lancese.com.br/item/59530/detalhes');
  await expect(
    screen.findByText(filledFromReadingText(LINK_FIELD_COUNT, screenCopy.reading.linkSourceName)),
  ).resolves.toBeVisible();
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
  const pages = {
    text: vi.fn<(link: string) => Promise<string | null>>(() => Promise.resolve(FULL_LISTING)),
  };
  const { groupId } = await workerGroup({ ...testPorts(), listingPages: pages });
  openApplication(`/groups/${groupId}?dialog=new-lot`);
  await screen.findByLabelText(copy.lot.link);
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
  const apartmentLabel = propertyKindLabel(PropertyKind.APARTMENT);
  await expect(
    screen.findByRole('heading', { level: 1, name: startingWith(`${apartmentLabel} · `) }),
  ).resolves.toBeVisible();
  expect(screen.getByText(READ_RECORD_NUMBER)).toBeVisible();
  expect(screen.getByText(READ_DESCRIPTION)).toBeVisible();
});

test('says the link could not be read when the request fails', async () => {
  const { groupId } = await workerGroup();
  openApplication(`/groups/${groupId}?dialog=new-lot`);
  await screen.findByLabelText(copy.lot.link);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Offline.')));
  type(copy.lot.link, 'https://leiloes.example.test/lote/8');
  await expect(screen.findByText(screenCopy.reading.failed)).resolves.toBeVisible();
  expect(screen.getByRole('button', { name: copy.import.manualEntry })).toBeVisible();
});

function listingAt(link: string): string | null {
  return link.includes(FAILING_LINK_MARK) ? null : LISTING;
}

type ListingPagesMock = { text: Mock<(link: string) => Promise<string | null>> };
