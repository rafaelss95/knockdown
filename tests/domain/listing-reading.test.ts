import { expect, test } from 'vitest';
import { SaleType } from '#source/domain/diligence.ts';
import { ListingField, listingSuggestions } from '#source/domain/listing-reading.ts';
import { PropertyKind } from '#source/domain/lot.ts';

const QUOTE_LENGTH = 60;
const LANCESE_PRICE_IN_CENTS = 72_000_000;
const LANCESE_AREA_IN_SQUARE_DECIMETERS = 109_000;
const PRIVATE_AREA_IN_SQUARE_DECIMETERS = 4425;
const APARTMENT_PRICE_IN_CENTS = 8_200_000;
const APARTMENT_FLOOR_NUMBER = 3;
const APARTMENT_BEDROOM_COUNT = 2;
const LANCESE_TEXT = [
  '61ª Hasta Pública do Tribunal Regional do Trabalho da 20ª Região - Lote 001',
  'RECANTO DAS CHÁCARAS - POVOADO ROBALO - ARACAJU/SE',
  'Venda Direta R$720.000,00',
  'Valor de Avaliação: R$1.200.000,00',
  'LEILÃO JUDICIAL Online',
  'Cidade: Aracaju/SE',
  'Endereço: Rua José Honorino Gama, 268',
  'Matrícula: 16.357 do 5º Ofício da Comarca de Aracaju',
  'Descrição: lote no 14, da Quadra A, com área de 1.090,00 m², medindo 54 m de frente.',
].join('\n');
const APARTMENT_TEXT =
  'Apartamento residencial no 3º andar, 2 quartos, 1 banheiro, 1 vaga de garagem coberta, 44,25 m² de área privativa. Lance mínimo: R$ 82.000,00. Leilão extrajudicial. Bairro: Jabotiana, Aracaju';

test('reads the values of an auctioneer page with the passage each came from', () => {
  const suggestions = listingSuggestions(LANCESE_TEXT);
  const byField = new Map(suggestions.map((entry) => [entry.field, entry]));
  expect(byField.get(ListingField.APPRAISAL)).toEqual({
    field: ListingField.APPRAISAL,
    quote: 'Valor de Avaliação: R$1.200.000,00',
    value: 120_000_000,
  });
  expect(byField.get(ListingField.PRICE)?.value).toBe(LANCESE_PRICE_IN_CENTS);
  expect(byField.get(ListingField.SALE_TYPE)?.value).toBe(SaleType.JUDICIAL);
  expect(byField.get(ListingField.KIND)?.value).toBe(PropertyKind.LAND);
  expect(byField.get(ListingField.TOTAL_AREA)?.value).toBe(LANCESE_AREA_IN_SQUARE_DECIMETERS);
  expect(byField.get(ListingField.CITY)?.value).toBe('Aracaju');
  expect(byField.get(ListingField.STATE)?.value).toBe('SE');
  expect(byField.get(ListingField.ADDRESS)?.value).toBe('Rua José Honorino Gama, 268');
  expect(byField.get(ListingField.RECORD_NUMBER)?.value).toBe(
    '16.357 do 5º Ofício da Comarca de Aracaju',
  );
  expect(String(byField.get(ListingField.DESCRIPTION)?.value)).toMatch(/^lote no 14, da Quadra A/u);
  expect(byField.get(ListingField.DESCRIPTION)?.quote).toMatch(/^Descrição: lote no 14.{20,}…$/u);
  expect(byField.get(ListingField.DESCRIPTION)?.quote.length).toBeLessThanOrEqual(QUOTE_LENGTH);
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
  expect(byField.get(ListingField.NEIGHBORHOOD)).toBe('Jabotiana');
  expect(
    listingSuggestions('Cidade: Nossa Senhora do Socorro/SE').map((entry) => entry.value),
  ).toEqual(['Nossa Senhora do Socorro', 'SE']);
});

test('reads the ground floor and finds nothing in an unrelated text', () => {
  const ground = listingSuggestions('Casa térrea? Não: apartamento no térreo, venda direta.');
  expect(ground.find((entry) => entry.field === ListingField.FLOOR)?.value).toBe(0);
  expect(ground.find((entry) => entry.field === ListingField.KIND)?.value).toBe(PropertyKind.HOUSE);
  expect(ground.find((entry) => entry.field === ListingField.SALE_TYPE)?.value).toBe(
    SaleType.DIRECT_SALE,
  );
  expect(listingSuggestions('Página não encontrada')).toEqual([]);
});

test('tells a rural property and a parking space from the other kinds', () => {
  const kindOf = (text: string): unknown =>
    new Map(listingSuggestions(text).map((entry) => [entry.field, entry.value])).get(
      ListingField.KIND,
    );
  expect(kindOf('Chácara com casa sede e pomar, 2 ha.')).toBe(PropertyKind.RURAL);
  expect(kindOf('Imóvel rural na zona de expansão.')).toBe(PropertyKind.RURAL);
  expect(kindOf('Box de garagem no subsolo do edifício.')).toBe(PropertyKind.PARKING_SPACE);
  expect(kindOf('Vaga de garagem coberta e demarcada.')).toBe(PropertyKind.PARKING_SPACE);
  expect(kindOf('Apartamento com 1 vaga de garagem.')).toBe(PropertyKind.APARTMENT);
});
