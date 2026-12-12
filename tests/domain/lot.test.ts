import { expect, test } from 'vitest';
import type { Lot, SavedSearch } from '#source/domain/lot';
import { SaleType } from '#source/domain/diligence';
import {
  lotChanges,
  LotField,
  lotFieldValue,
  LotSource,
  matchesSearch,
  mergeReportedLot,
  normalizedPlaceName,
  PropertyKind,
  usesUrbanAreaPrices,
  withFieldValue,
} from '#source/domain/lot';
import { lotPhotos, photoCandidates } from '#source/domain/lot-photo';
import { coastCity, sampleCity, sampleNeighborhood } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

const PRICE_IN_CENTS = 10_000_000;
const DISCOUNT_IN_BASIS_POINTS = 4000;
const APPRAISAL_IN_CENTS = 16_666_667;
const MEASURED_AREA_IN_SQUARE_DECIMETERS = 4300;
const LOWER_PRICE_IN_CENTS = 9_000_000;
const lot: Lot = {
  address: 'Rua Exemplo, 100',
  appraisalValueInCents: APPRAISAL_IN_CENTS,
  bathroomCount: 1,
  bedroomCount: 2,
  city: sampleCity,
  description: 'Apartment',
  discountInBasisPoints: DISCOUNT_IN_BASIS_POINTS,
  floorNumber: 0,
  hasElevator: false,
  kind: PropertyKind.APARTMENT,
  link: 'https://example.test/lot',
  neighborhood: sampleNeighborhood,
  parkingSpaceCount: 1,
  photoLink: null,
  priceInCents: PRICE_IN_CENTS,
  privateAreaInSquareDecimeters: 4425,
  recordNumber: '',
  saleType: SaleType.EXTRAJUDICIAL,
  source: LotSource.CAIXA,
  sourceIdentifier: '1000000000001',
  state: 'TO',
  totalAreaInSquareDecimeters: null,
};
const open: SavedSearch = {
  cities: [],
  kinds: [],
  maximumPriceInCents: null,
  minimumDiscountInBasisPoints: null,
  saleTypes: [],
  states: [],
};

test('normalizes place names without accents or extra spaces', () => {
  expect(normalizedPlaceName('  São   Cristóvão ')).toBe('sao cristovao');
});

test('matches a lot against each saved search filter', () => {
  expect({
    city: matchesSearch(lot, { ...open, cities: [sampleCity.toUpperCase()] }),
    discount: matchesSearch(lot, {
      ...open,
      minimumDiscountInBasisPoints: DISCOUNT_IN_BASIS_POINTS,
    }),
    kind: matchesSearch(lot, { ...open, kinds: [PropertyKind.APARTMENT] }),
    open: matchesSearch(lot, open),
    price: matchesSearch(lot, { ...open, maximumPriceInCents: PRICE_IN_CENTS }),
    saleType: matchesSearch(lot, { ...open, saleTypes: [SaleType.EXTRAJUDICIAL] }),
    state: matchesSearch(lot, { ...open, states: ['to'] }),
  }).toEqual({
    city: true,
    discount: true,
    kind: true,
    open: true,
    price: true,
    saleType: true,
    state: true,
  });
});

test('rejects a lot that misses a filter or lacks the value a filter needs', () => {
  const unknown = {
    ...lot,
    city: null,
    discountInBasisPoints: null,
    priceInCents: null,
    saleType: null,
  };
  expect(
    [
      matchesSearch(lot, { ...open, cities: [coastCity] }),
      matchesSearch(unknown, { ...open, cities: [sampleCity] }),
      matchesSearch(lot, { ...open, states: ['SP'] }),
      matchesSearch(lot, { ...open, kinds: [PropertyKind.HOUSE] }),
      matchesSearch(lot, { ...open, saleTypes: [SaleType.DIRECT_SALE] }),
      matchesSearch(unknown, { ...open, saleTypes: [SaleType.DIRECT_SALE] }),
      matchesSearch(lot, { ...open, maximumPriceInCents: PRICE_IN_CENTS - 1 }),
      matchesSearch(unknown, { ...open, maximumPriceInCents: PRICE_IN_CENTS }),
      matchesSearch(lot, { ...open, minimumDiscountInBasisPoints: DISCOUNT_IN_BASIS_POINTS + 1 }),
      matchesSearch(unknown, { ...open, minimumDiscountInBasisPoints: DISCOUNT_IN_BASIS_POINTS }),
    ].some(Boolean),
  ).toBe(false);
  expect(matchesSearch(unknown, open)).toBe(true);
});

test('lists the tracked fields that changed between two versions', () => {
  expect(lotChanges(lot, lot)).toEqual([]);
  expect(
    lotChanges(lot, {
      ...lot,
      appraisalValueInCents: PRICE_IN_CENTS,
      discountInBasisPoints: 0,
      priceInCents: APPRAISAL_IN_CENTS,
      saleType: SaleType.DIRECT_SALE,
    }),
  ).toEqual([LotField.APPRAISAL_VALUE, LotField.DISCOUNT, LotField.PRICE, LotField.SALE_TYPE]);
});

test('reads and writes every tracked field of a lot', () => {
  const values = [
    PRICE_IN_CENTS,
    0,
    APPRAISAL_IN_CENTS,
    MEASURED_AREA_IN_SQUARE_DECIMETERS,
    SaleType.JUDICIAL,
    null,
  ];
  const fields = [
    LotField.APPRAISAL_VALUE,
    LotField.DISCOUNT,
    LotField.PRICE,
    LotField.PRIVATE_AREA,
    LotField.SALE_TYPE,
    LotField.TOTAL_AREA,
  ];
  const written = fields.reduce(
    (accumulator, field, index) => withFieldValue(accumulator, field, values[index] ?? null),
    lot,
  );
  expect(fields.map((field) => lotFieldValue(written, field))).toEqual(values);
  expect(lotChanges(lot, written)).toEqual([
    LotField.APPRAISAL_VALUE,
    LotField.DISCOUNT,
    LotField.PRICE,
    LotField.PRIVATE_AREA,
    LotField.SALE_TYPE,
  ]);
  expect(withFieldValue(lot, LotField.SALE_TYPE, PRICE_IN_CENTS).saleType).toBeNull();
});

test('keeps a member correction when a later list changes another field', () => {
  const corrected = withFieldValue(lot, LotField.PRIVATE_AREA, MEASURED_AREA_IN_SQUARE_DECIMETERS);
  const reported = { ...lot, description: 'New text', priceInCents: LOWER_PRICE_IN_CENTS };
  expect(mergeReportedLot(corrected, reported, [LotField.PRICE])).toEqual({
    ...reported,
    privateAreaInSquareDecimeters: MEASURED_AREA_IN_SQUARE_DECIMETERS,
  });
});

test('prices only built urban kinds by the area', () => {
  expect(
    Object.values(PropertyKind)
      .filter((kind) => usesUrbanAreaPrices(kind))
      .toSorted(),
  ).toEqual(
    [
      PropertyKind.APARTMENT,
      PropertyKind.COMMERCIAL,
      PropertyKind.HOUSE,
      PropertyKind.OTHER,
      PropertyKind.UNIDENTIFIED,
    ].toSorted(),
  );
});

test('lists the photo of a lot with where it came from and when it was read', () => {
  const readAt = '2026-02-28T09:00:00.000Z';
  expect(lotPhotos(sampleLot({ photoLink: ' https://example.test/f.jpg ' }), readAt)).toEqual([
    { link: 'https://example.test/f.jpg', readAt, source: LotSource.CAIXA },
  ]);
  expect(lotPhotos(sampleLot({ photoLink: null }), readAt)).toEqual([]);
  expect(lotPhotos(sampleLot({ photoLink: '  ' }), readAt)).toEqual([]);
});

test('lists the next photo addresses of a CAIXA photo to try, and none for another address', () => {
  const readAt = '2026-02-28T09:00:00.000Z';
  const series = 'https://venda-imoveis.caixa.gov.br/fotos/F8444411400276';
  const candidates = photoCandidates(sampleLot({ photoLink: `${series}21.jpg` }), readAt);
  const [next] = candidates;
  expect(next).toEqual({ link: `${series}22.jpg`, readAt, source: LotSource.CAIXA });
  expect(candidates.at(-1)?.link).toBe(`${series}40.jpg`);
  expect(photoCandidates(sampleLot({ photoLink: 'https://example.test/f.jpg' }), readAt)).toEqual(
    [],
  );
  expect(
    photoCandidates(sampleLot({ photoLink: `${series}21.jpg`, source: LotSource.MANUAL }), readAt),
  ).toEqual([]);
});
