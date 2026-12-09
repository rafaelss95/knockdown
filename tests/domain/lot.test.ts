import { expect, test } from "vitest";
import type { Lot, SavedSearch } from "#source/domain/lot.ts";
import { SaleType } from "#source/domain/diligence.ts";
import {
  LotField,
  lotChanges,
  LotSource,
  matchesSearch,
  normalizedPlaceName,
  PropertyKind,
} from "#source/domain/lot.ts";

const PRICE_IN_CENTS = 10_000_000;
const DISCOUNT_IN_BASIS_POINTS = 4000;
const APPRAISAL_IN_CENTS = 16_666_667;
const lot: Lot = {
  address: "Rua Exemplo, 100",
  appraisalValueInCents: APPRAISAL_IN_CENTS,
  bedroomCount: 2,
  city: "Aracaju",
  description: "Apartment",
  discountInBasisPoints: DISCOUNT_IN_BASIS_POINTS,
  district: "Jabotiana",
  kind: PropertyKind.APARTMENT,
  link: "https://example.test/lot",
  parkingSpaceCount: 1,
  priceInCents: PRICE_IN_CENTS,
  privateAreaInSquareDecimeters: 4425,
  saleType: SaleType.EXTRAJUDICIAL,
  source: LotSource.CAIXA,
  sourceIdentifier: "8444411404840",
  state: "SE",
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

test("normalizes place names without accents or extra spaces", () => {
  expect(normalizedPlaceName("  São   Cristóvão ")).toBe("sao cristovao");
});

test("matches a lot against each saved search filter", () => {
  expect({
    city: matchesSearch(lot, { ...open, cities: ["ARACAJU"] }),
    discount: matchesSearch(lot, {
      ...open,
      minimumDiscountInBasisPoints: DISCOUNT_IN_BASIS_POINTS,
    }),
    kind: matchesSearch(lot, { ...open, kinds: [PropertyKind.APARTMENT] }),
    open: matchesSearch(lot, open),
    price: matchesSearch(lot, { ...open, maximumPriceInCents: PRICE_IN_CENTS }),
    saleType: matchesSearch(lot, { ...open, saleTypes: [SaleType.EXTRAJUDICIAL] }),
    state: matchesSearch(lot, { ...open, states: ["se"] }),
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

test("rejects a lot that misses a filter or lacks the value a filter needs", () => {
  const unknown = {
    ...lot,
    city: null,
    discountInBasisPoints: null,
    priceInCents: null,
    saleType: null,
  };
  expect(
    [
      matchesSearch(lot, { ...open, cities: ["Lagarto"] }),
      matchesSearch(unknown, { ...open, cities: ["Aracaju"] }),
      matchesSearch(lot, { ...open, states: ["SP"] }),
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

test("lists the tracked fields that changed between two versions", () => {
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
