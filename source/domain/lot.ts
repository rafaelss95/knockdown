import type { SaleType } from "#source/domain/diligence.ts";

export enum LotField {
  APPRAISAL_VALUE = "appraisal-value",
  DISCOUNT = "discount",
  PRICE = "price",
  SALE_TYPE = "sale-type",
}

export enum LotSource {
  CAIXA = "caixa",
  MANUAL = "manual",
}

export enum PropertyKind {
  APARTMENT = "apartment",
  COMMERCIAL = "commercial",
  HOUSE = "house",
  LAND = "land",
  OTHER = "other",
}

export function normalizedPlaceName(text: string): string {
  return text
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll(/\s+/gu, " ")
    .trim();
}

export function matchesSearch(lot: Lot, search: SavedSearch): boolean {
  return (
    matchesState(lot, search) &&
    matchesCity(lot, search) &&
    matchesList(lot.kind, search.kinds) &&
    (search.saleTypes.length === 0 ||
      (lot.saleType != null && search.saleTypes.includes(lot.saleType))) &&
    isWithinMaximum(lot.priceInCents, search.maximumPriceInCents) &&
    isAtLeastMinimum(lot.discountInBasisPoints, search.minimumDiscountInBasisPoints)
  );
}

export function lotChanges(previous: Lot, next: Lot): LotField[] {
  const changes: LotField[] = [];
  if (previous.appraisalValueInCents !== next.appraisalValueInCents) {
    changes.push(LotField.APPRAISAL_VALUE);
  }
  if (previous.discountInBasisPoints !== next.discountInBasisPoints) {
    changes.push(LotField.DISCOUNT);
  }
  if (previous.priceInCents !== next.priceInCents) {
    changes.push(LotField.PRICE);
  }
  if (previous.saleType !== next.saleType) {
    changes.push(LotField.SALE_TYPE);
  }
  return changes;
}

function matchesState(lot: Lot, search: SavedSearch): boolean {
  return (
    search.states.length === 0 ||
    search.states.some((state) => state.toUpperCase() === lot.state.toUpperCase())
  );
}

function matchesCity(lot: Lot, search: SavedSearch): boolean {
  if (search.cities.length === 0) {
    return true;
  }
  const city = lot.city;
  if (city == null) {
    return false;
  }
  const name = normalizedPlaceName(city);
  return search.cities.some((candidate) => normalizedPlaceName(candidate) === name);
}

function matchesList<T>(item: T, allowed: readonly T[]): boolean {
  return allowed.length === 0 || allowed.includes(item);
}

function isWithinMaximum(amount: number | null, maximum: number | null): boolean {
  return maximum == null || (amount != null && amount <= maximum);
}

function isAtLeastMinimum(amount: number | null, minimum: number | null): boolean {
  return minimum == null || (amount != null && amount >= minimum);
}

export type Lot = {
  address: string;
  appraisalValueInCents: number | null;
  bedroomCount: number | null;
  city: string | null;
  description: string;
  discountInBasisPoints: number | null;
  district: string;
  kind: PropertyKind;
  link: string;
  parkingSpaceCount: number | null;
  priceInCents: number | null;
  privateAreaInSquareDecimeters: number | null;
  saleType: SaleType | null;
  source: LotSource;
  sourceIdentifier: string;
  state: string;
  totalAreaInSquareDecimeters: number | null;
};

export type SavedSearch = {
  cities: readonly string[];
  kinds: readonly PropertyKind[];
  maximumPriceInCents: number | null;
  minimumDiscountInBasisPoints: number | null;
  saleTypes: readonly SaleType[];
  states: readonly string[];
};
