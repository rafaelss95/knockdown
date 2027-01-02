import type { InferOutput } from 'valibot';
import { boolean, enum_, nullable, number, object, string } from 'valibot';
import { SaleType } from '#source/domain/diligence';
import { listSchema } from '#source/domain/list-schema';

const ACCENT_MARK_PATTERN = /\p{M}/gu;
const SPACE_PATTERN = /\s+/gu;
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
      return false;
    case PropertyKind.LAND:
      return true;
    case PropertyKind.OTHER:
    case PropertyKind.PARKING_SPACE:
    case PropertyKind.RURAL:
    case PropertyKind.UNIDENTIFIED:
      return false;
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
      return true;
    case PropertyKind.LAND:
      return false;
    case PropertyKind.OTHER:
      return true;
    case PropertyKind.PARKING_SPACE:
    case PropertyKind.RURAL:
      return false;
    case PropertyKind.UNIDENTIFIED:
      return true;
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
    .replaceAll(ACCENT_MARK_PATTERN, '')
    .toLowerCase()
    .replaceAll(SPACE_PATTERN, ' ')
    .trim();
}

export function matchesSearch(lot: Lot, search: SavedSearch): boolean {
  return (
    matchesPlace(lot, search) &&
    matchesList(lot.kind, search.kinds) &&
    matchesList(lot.saleType, search.saleTypes) &&
    matchesFigures(lot, search)
  );
}

function matchesPlace(lot: Lot, search: SavedSearch): boolean {
  return matchesState(lot, search) && matchesCity(lot, search);
}

function matchesFigures(lot: Lot, search: SavedSearch): boolean {
  return (
    isWithinMaximum(lot.priceInCents, search.maximumPriceInCents) &&
    isAtLeastMinimum(lot.discountInBasisPoints, search.minimumDiscountInBasisPoints)
  );
}

export function lotChanges(previous: Lot, next: Lot): ReadonlyArray<LotField> {
  return Object.values(LotField).filter(
    (field) => lotFieldValue(previous, field) !== lotFieldValue(next, field),
  );
}

const fieldValues: Readonly<Record<LotField, (lot: Lot) => LotFieldValue>> = {
  [LotField.APPRAISAL_VALUE]: (lot) => lot.appraisalValueInCents,
  [LotField.BATHROOMS]: (lot) => lot.bathroomCount,
  [LotField.DISCOUNT]: (lot) => lot.discountInBasisPoints,
  [LotField.ELEVATOR]: (lot) => (lot.hasElevator == null ? null : Number(lot.hasElevator)),
  [LotField.FLOOR]: (lot) => lot.floorNumber,
  [LotField.PRICE]: (lot) => lot.priceInCents,
  [LotField.PRIVATE_AREA]: (lot) => lot.privateAreaInSquareDecimeters,
  [LotField.SALE_TYPE]: (lot) => lot.saleType,
  [LotField.TOTAL_AREA]: (lot) => lot.totalAreaInSquareDecimeters,
};

export function lotFieldValue(lot: Lot, field: LotField): LotFieldValue {
  return fieldValues[field](lot);
}

const fieldChanges: Readonly<Record<LotField, (value: LotFieldValue) => Partial<Lot>>> = {
  [LotField.APPRAISAL_VALUE]: (value) => ({ appraisalValueInCents: numberOf(value) }),
  [LotField.BATHROOMS]: (value) => ({ bathroomCount: numberOf(value) }),
  [LotField.DISCOUNT]: (value) => ({ discountInBasisPoints: numberOf(value) }),
  [LotField.ELEVATOR]: (value) => {
    const amount = numberOf(value);
    return { hasElevator: amount == null ? null : amount > 0 };
  },
  [LotField.FLOOR]: (value) => ({ floorNumber: numberOf(value) }),
  [LotField.PRICE]: (value) => ({ priceInCents: numberOf(value) }),
  [LotField.PRIVATE_AREA]: (value) => ({ privateAreaInSquareDecimeters: numberOf(value) }),
  [LotField.SALE_TYPE]: (value) => ({ saleType: typeof value === 'string' ? value : null }),
  [LotField.TOTAL_AREA]: (value) => ({ totalAreaInSquareDecimeters: numberOf(value) }),
};

function numberOf(value: LotFieldValue): number | null {
  return typeof value === 'number' ? value : null;
}

export function withFieldValue(lot: Lot, field: LotField, value: LotFieldValue): Lot {
  return { ...lot, ...fieldChanges[field](value) };
}

export function mergeReportedLot(
  working: Lot,
  reported: Lot,
  changes: ReadonlyArray<LotField>,
): Lot {
  let merged = reported;
  for (const field of Object.values(LotField)) {
    if (changes.includes(field)) {
      continue;
    }
    merged = withFieldValue(merged, field, lotFieldValue(working, field));
  }
  return merged;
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
  const { city } = lot;
  if (city == null) {
    return false;
  }
  const name = normalizedPlaceName(city);
  return search.cities.some((candidate) => normalizedPlaceName(candidate) === name);
}

function matchesList<T>(item: T | null, allowed: ReadonlyArray<T>): boolean {
  return allowed.length === 0 || (item != null && allowed.includes(item));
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
  cities: listSchema(string()),
  kinds: listSchema(enum_(PropertyKind)),
  maximumPriceInCents: nullable(number()),
  minimumDiscountInBasisPoints: nullable(number()),
  saleTypes: listSchema(enum_(SaleType)),
  states: listSchema(string()),
});

export type Lot = InferOutput<typeof lotSchema>;

export type LotFieldValue = number | SaleType | null;

type MeasuredLot = {
  privateAreaInSquareDecimeters: number | null;
  totalAreaInSquareDecimeters: number | null;
};

export type SavedSearch = InferOutput<typeof savedSearchSchema>;
