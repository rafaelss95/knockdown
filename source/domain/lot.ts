import type { InferOutput } from 'valibot';
import { array, boolean, enum_, nullable, number, object, pipe, readonly, string } from 'valibot';
import { SaleType } from '#source/domain/diligence';

export const GROUND_FLOOR_NUMBER = 0;
export const MAXIMUM_FLOOR_NUMBER = 99;
export const FLOOR_DIGIT_COUNT = 2;

export enum LotField {
  APPRAISAL_VALUE = 'appraisal-value',
  BATHROOMS = 'bathrooms',
  DISCOUNT = 'discount',
  ELEVATOR = 'elevator',
  FLOOR = 'floor',
  PRICE = 'price',
  PRIVATE_AREA = 'private-area',
  SALE_TYPE = 'sale-type',
  TOTAL_AREA = 'total-area',
}

export enum LotSource {
  CAIXA = 'caixa',
  MANUAL = 'manual',
}

export enum PropertyKind {
  APARTMENT = 'apartment',
  COMMERCIAL = 'commercial',
  HOUSE = 'house',
  LAND = 'land',
  OTHER = 'other',
  PARKING_SPACE = 'parking-space',
  RURAL = 'rural',
  UNIDENTIFIED = 'unidentified',
}

export function isApartment(kind: PropertyKind): boolean {
  switch (kind) {
    case PropertyKind.APARTMENT:
      return true;
    case PropertyKind.COMMERCIAL:
    case PropertyKind.HOUSE:
    case PropertyKind.LAND:
    case PropertyKind.OTHER:
    case PropertyKind.PARKING_SPACE:
    case PropertyKind.RURAL:
    case PropertyKind.UNIDENTIFIED:
      return false;
  }
}

export function isLand(kind: PropertyKind): boolean {
  switch (kind) {
    case PropertyKind.APARTMENT:
    case PropertyKind.COMMERCIAL:
    case PropertyKind.HOUSE:
    case PropertyKind.OTHER:
    case PropertyKind.PARKING_SPACE:
    case PropertyKind.RURAL:
    case PropertyKind.UNIDENTIFIED:
      return false;
    case PropertyKind.LAND:
      return true;
  }
}

export function isFromCaixa(source: LotSource): boolean {
  switch (source) {
    case LotSource.CAIXA:
      return true;
    case LotSource.MANUAL:
      return false;
  }
}

export function usesUrbanAreaPrices(kind: PropertyKind): boolean {
  switch (kind) {
    case PropertyKind.APARTMENT:
    case PropertyKind.COMMERCIAL:
    case PropertyKind.HOUSE:
    case PropertyKind.OTHER:
    case PropertyKind.UNIDENTIFIED:
      return true;
    case PropertyKind.LAND:
    case PropertyKind.PARKING_SPACE:
    case PropertyKind.RURAL:
      return false;
  }
}

export function isFloorNumber(value: number): boolean {
  return (
    Number.isSafeInteger(value) && value >= GROUND_FLOOR_NUMBER && value <= MAXIMUM_FLOOR_NUMBER
  );
}

export function areaOf(lot: MeasuredLot): number | null {
  return lot.privateAreaInSquareDecimeters ?? lot.totalAreaInSquareDecimeters;
}

export function normalizedPlaceName(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll(/\s+/gu, ' ')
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
  return Object.values(LotField).filter(
    (field) => lotFieldValue(previous, field) !== lotFieldValue(next, field),
  );
}

export function lotFieldValue(lot: Lot, field: LotField): LotFieldValue {
  switch (field) {
    case LotField.APPRAISAL_VALUE:
      return lot.appraisalValueInCents;
    case LotField.BATHROOMS:
      return lot.bathroomCount;
    case LotField.DISCOUNT:
      return lot.discountInBasisPoints;
    case LotField.ELEVATOR:
      return lot.hasElevator == null ? null : Number(lot.hasElevator);
    case LotField.FLOOR:
      return lot.floorNumber;
    case LotField.PRICE:
      return lot.priceInCents;
    case LotField.PRIVATE_AREA:
      return lot.privateAreaInSquareDecimeters;
    case LotField.SALE_TYPE:
      return lot.saleType;
    case LotField.TOTAL_AREA:
      return lot.totalAreaInSquareDecimeters;
  }
}

export function withFieldValue(lot: Lot, field: LotField, value: LotFieldValue): Lot {
  const amount = typeof value === 'number' ? value : null;
  switch (field) {
    case LotField.APPRAISAL_VALUE:
      return { ...lot, appraisalValueInCents: amount };
    case LotField.BATHROOMS:
      return { ...lot, bathroomCount: amount };
    case LotField.DISCOUNT:
      return { ...lot, discountInBasisPoints: amount };
    case LotField.ELEVATOR:
      return { ...lot, hasElevator: amount == null ? null : amount > 0 };
    case LotField.FLOOR:
      return { ...lot, floorNumber: amount };
    case LotField.PRICE:
      return { ...lot, priceInCents: amount };
    case LotField.PRIVATE_AREA:
      return { ...lot, privateAreaInSquareDecimeters: amount };
    case LotField.SALE_TYPE:
      return { ...lot, saleType: typeof value === 'string' ? value : null };
    case LotField.TOTAL_AREA:
      return { ...lot, totalAreaInSquareDecimeters: amount };
  }
}

export function mergeReportedLot(working: Lot, reported: Lot, changes: readonly LotField[]): Lot {
  return Object.values(LotField).reduce(
    (accumulator, field) =>
      changes.includes(field)
        ? accumulator
        : withFieldValue(accumulator, field, lotFieldValue(working, field)),
    reported,
  );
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

export const lotSchema = object({
  address: string(),
  appraisalValueInCents: nullable(number()),
  bathroomCount: nullable(number()),
  bedroomCount: nullable(number()),
  city: nullable(string()),
  description: string(),
  discountInBasisPoints: nullable(number()),
  floorNumber: nullable(number()),
  hasElevator: nullable(boolean()),
  kind: enum_(PropertyKind),
  link: string(),
  neighborhood: string(),
  parkingSpaceCount: nullable(number()),
  photoLink: nullable(string()),
  priceInCents: nullable(number()),
  privateAreaInSquareDecimeters: nullable(number()),
  recordNumber: string(),
  saleType: nullable(enum_(SaleType)),
  source: enum_(LotSource),
  sourceIdentifier: string(),
  state: string(),
  totalAreaInSquareDecimeters: nullable(number()),
});
export const savedSearchSchema = object({
  cities: pipe(array(string()), readonly()),
  kinds: pipe(array(enum_(PropertyKind)), readonly()),
  maximumPriceInCents: nullable(number()),
  minimumDiscountInBasisPoints: nullable(number()),
  saleTypes: pipe(array(enum_(SaleType)), readonly()),
  states: pipe(array(string()), readonly()),
});

type MeasuredLot = {
  privateAreaInSquareDecimeters: number | null;
  totalAreaInSquareDecimeters: number | null;
};

export type LotFieldValue = number | SaleType | null;

export type Lot = InferOutput<typeof lotSchema>;

export type SavedSearch = InferOutput<typeof savedSearchSchema>;
