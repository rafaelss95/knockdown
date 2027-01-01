import { expect, test } from 'vitest';
import type { ListingSuggestion } from '#source/domain/listing-reading';
import { SaleType } from '#source/domain/diligence';
import { ListingField, listingSuggestions } from '#source/domain/listing-reading';
import { PropertyKind } from '#source/domain/lot';
import { required } from '#tests/support/required';

const LARGE_GROUP_COUNT = 200;
const QUOTE_LENGTH = 60;
const LANCESE_PRICE_IN_CENTS = 72_000_000;
const LANCESE_AREA_IN_SQUARE_DECIMETERS = 109_000;
const PRIVATE_AREA_IN_SQUARE_DECIMETERS = 4425;
const APARTMENT_PRICE_IN_CENTS = 8_200_000;
const APARTMENT_FLOOR_NUMBER = 3;
const APARTMENT_BEDROOM_COUNT = 2;
const LANCESE_TEXT = [
  '61ª Hasta Pública do Tribunal Regional do Trabalho da 20ª Região - Lote 001',
  'RECANTO DAS CHÁCARAS - POVOADO ROBALO - CIDADE EXEMPLO/TO',
  'Venda Direta R$720.000,00',
  'Valor de Avaliação: R$1.200.000,00',
  'LEILÃO JUDICIAL Online',
  'Cidade: Cidade Exemplo/TO',
  'Endereço: Rua Exemplo Dois, 200',
  'Matrícula: 12.345 do 1º Ofício da Comarca de Cidade Exemplo',
  'Descrição: lote no 14, da Quadra A, com área de 1.090,00 m², medindo 54 m de frente.',
].join('\n');
const APARTMENT_TEXT =
  'Apartamento residencial no 3º andar, 2 quartos, 1 banheiro, 1 vaga de garagem coberta, 44,25 m² de área privativa. Lance mínimo: R$ 82.000,00. Leilão extrajudicial. Bairro: Jasmim, Cidade Exemplo';

test('reads the values of an auctioneer page with the passage each came from', () => {
  const suggestions = listingSuggestions(LANCESE_TEXT);
  const byField = new Map(suggestions.map((entry) => [entry.field, entry]));
  const readAs = (field: ListingField): ListingSuggestion => required(byField.get(field));
  expect(readAs(ListingField.APPRAISAL)).toStrictEqual({
    field: ListingField.APPRAISAL,
    quote: 'Valor de Avaliação: R$1.200.000,00',
    value: 120_000_000,
  });
  expect(readAs(ListingField.PRICE).value).toBe(LANCESE_PRICE_IN_CENTS);
  expect(readAs(ListingField.SALE_TYPE).value).toBe(SaleType.JUDICIAL);
  expect(readAs(ListingField.KIND).value).toBe(PropertyKind.LAND);
  expect(readAs(ListingField.TOTAL_AREA).value).toBe(LANCESE_AREA_IN_SQUARE_DECIMETERS);
  expect(readAs(ListingField.CITY).value).toBe('Cidade Exemplo');
  expect(readAs(ListingField.STATE).value).toBe('TO');
  expect(readAs(ListingField.ADDRESS).value).toBe('Rua Exemplo Dois, 200');
  expect(readAs(ListingField.RECORD_NUMBER).value).toBe(
    '12.345 do 1º Ofício da Comarca de Cidade Exemplo',
  );
  expect(String(readAs(ListingField.DESCRIPTION).value)).toMatch(/^lote no 14, da Quadra A/u);
  expect(readAs(ListingField.DESCRIPTION).quote).toMatch(/^Descrição: lote no 14.{20,}…$/u);
  expect(readAs(ListingField.DESCRIPTION).quote.length).toBeLessThanOrEqual(QUOTE_LENGTH);
  expect(byField.has(ListingField.BEDROOMS)).toBe(false);
});

test('reads rooms, floor, parking, and private area from an ad', () => {
  const byField = new Map(
    listingSuggestions(APARTMENT_TEXT).map((entry) => [entry.field, entry.value]),
  );
  expect(byField.get(ListingField.KIND)).toBe(PropertyKind.APARTMENT);
  expect(byField.get(ListingField.FLOOR)).toBe(APARTMENT_FLOOR_NUMBER);
  expect(byField.get(ListingField.BEDROOMS)).toBe(APARTMENT_BEDROOM_COUNT);
  expect(byField.get(ListingField.BATHROOMS)).toBe(1);
  expect(byField.get(ListingField.PARKING)).toBe(1);
  expect(byField.get(ListingField.PRIVATE_AREA)).toBe(PRIVATE_AREA_IN_SQUARE_DECIMETERS);
  expect(byField.get(ListingField.PRICE)).toBe(APARTMENT_PRICE_IN_CENTS);
  expect(byField.get(ListingField.SALE_TYPE)).toBe(SaleType.EXTRAJUDICIAL);
  expect(byField.get(ListingField.NEIGHBORHOOD)).toBe('Jasmim');
  expect(listingSuggestions('Cidade: Cidade Vizinha/TO').map((entry) => entry.value)).toStrictEqual(
    ['Cidade Vizinha', 'TO'],
  );
});

test('reads the ground floor and finds nothing in an unrelated text', () => {
  const suggestions = listingSuggestions('Casa térrea? Não: apartamento no térreo, venda direta.');
  expect(suggestions.find((entry) => entry.field === ListingField.FLOOR)?.value).toBe(0);
  expect(suggestions.find((entry) => entry.field === ListingField.KIND)?.value).toBe(
    PropertyKind.HOUSE,
  );
  expect(suggestions.find((entry) => entry.field === ListingField.SALE_TYPE)?.value).toBe(
    SaleType.DIRECT_SALE,
  );
  expect(listingSuggestions('Página não encontrada')).toStrictEqual([]);
});

test('tells a rural property and a parking space from the other kinds', () => {
  expect(kindOf('Chácara com casa sede e pomar, 2 ha.')).toBe(PropertyKind.RURAL);
  expect(kindOf('Imóvel rural na zona de expansão.')).toBe(PropertyKind.RURAL);
  expect(kindOf('Box de garagem no subsolo do edifício.')).toBe(PropertyKind.PARKING_SPACE);
  expect(kindOf('Vaga de garagem coberta e demarcada.')).toBe(PropertyKind.PARKING_SPACE);
  expect(kindOf('Apartamento com 1 vaga de garagem.')).toBe(PropertyKind.APARTMENT);
});

function kindOf(text: string): unknown {
  return new Map(listingSuggestions(text).map((entry) => [entry.field, entry.value])).get(
    ListingField.KIND,
  );
}

test('leaves out an amount and an area that are too large to hold', () => {
  const thousands = '.999'.repeat(LARGE_GROUP_COUNT);
  expect(
    listingSuggestions(`Lance mínimo: R$ 1${thousands},00. Área total: 1${thousands},00 m²`),
  ).toStrictEqual([]);
});
