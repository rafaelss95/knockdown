import type { InferOutput } from 'valibot';
import { boolean, enum_, object } from 'valibot';
import type { SaleType } from '#source/domain/diligence';
import type { Lot } from '#source/domain/lot';
import { listSchema } from '#source/domain/list-schema';
import { ListingField } from '#source/domain/listing-reading';
import { LotField, LotSource, PropertyKind } from '#source/domain/lot';

export enum LotEditProblem {
  LOCKED = 'locked',
}

export function editedLot(lot: Lot, edit: LotEdit): Lot {
  return {
    ...lot,
    ...edit,
    city: edit.city.length === 0 ? null : edit.city,
    kind: edit.kind ?? lot.kind,
  };
}

export function changedLotFields(before: Lot, after: Lot): ReadonlyArray<ListingField> {
  return Object.values(ListingField).filter(
    (field) => listingValueOf(before, field) !== listingValueOf(after, field),
  );
}

export function lockedLotFields(lot: Lot): ReadonlyArray<ListingField> {
  switch (lot.source) {
    case LotSource.CAIXA:
      return Object.values(ListingField).filter((field) => isFilled(listingValueOf(lot, field)));
    case LotSource.MANUAL:
      return [];
  }
}

export function isLinkLocked(lot: Lot): boolean {
  return lot.source !== LotSource.MANUAL;
}

export function lotLock(lot: Lot): LotLock {
  return { fields: lockedLotFields(lot), isLinkLocked: isLinkLocked(lot) };
}

export function recordedFieldsOf(fields: ReadonlyArray<ListingField>): ReadonlyArray<LotField> {
  const recorded: LotField[] = [];
  for (const field of fields) {
    const lotField = lotFieldOf(field);
    if (lotField != null) {
      recorded.push(lotField);
    }
  }
  return recorded;
}

const lotFields: Readonly<Record<ListingField, LotField | null>> = {
  [ListingField.ADDRESS]: null,
  [ListingField.APPRAISAL]: LotField.APPRAISAL_VALUE,
  [ListingField.BATHROOMS]: LotField.BATHROOMS,
  [ListingField.BEDROOMS]: null,
  [ListingField.CITY]: null,
  [ListingField.DESCRIPTION]: null,
  [ListingField.FLOOR]: LotField.FLOOR,
  [ListingField.KIND]: null,
  [ListingField.NEIGHBORHOOD]: null,
  [ListingField.PARKING]: null,
  [ListingField.PRICE]: LotField.PRICE,
  [ListingField.PRIVATE_AREA]: LotField.PRIVATE_AREA,
  [ListingField.RECORD_NUMBER]: null,
  [ListingField.SALE_TYPE]: LotField.SALE_TYPE,
  [ListingField.STATE]: null,
  [ListingField.TOTAL_AREA]: LotField.TOTAL_AREA,
};

function lotFieldOf(field: ListingField): LotField | null {
  return lotFields[field];
}

const listingValues: Readonly<Record<ListingField, (lot: Lot) => number | string | null>> = {
  [ListingField.ADDRESS]: (lot) => lot.address,
  [ListingField.APPRAISAL]: (lot) => lot.appraisalValueInCents,
  [ListingField.BATHROOMS]: (lot) => lot.bathroomCount,
  [ListingField.BEDROOMS]: (lot) => lot.bedroomCount,
  [ListingField.CITY]: (lot) => lot.city,
  [ListingField.DESCRIPTION]: (lot) => lot.description,
  [ListingField.FLOOR]: (lot) => lot.floorNumber,
  [ListingField.KIND]: (lot) => lot.kind,
  [ListingField.NEIGHBORHOOD]: (lot) => lot.neighborhood,
  [ListingField.PARKING]: (lot) => lot.parkingSpaceCount,
  [ListingField.PRICE]: (lot) => lot.priceInCents,
  [ListingField.PRIVATE_AREA]: (lot) => lot.privateAreaInSquareDecimeters,
  [ListingField.RECORD_NUMBER]: (lot) => lot.recordNumber,
  [ListingField.SALE_TYPE]: (lot) => lot.saleType,
  [ListingField.STATE]: (lot) => lot.state,
  [ListingField.TOTAL_AREA]: (lot) => lot.totalAreaInSquareDecimeters,
};

function listingValueOf(lot: Lot, field: ListingField): number | string | null {
  return listingValues[field](lot);
}

function isFilled(value: number | string | null): boolean {
  return value != null && String(value).length > 0 && value !== PropertyKind.UNIDENTIFIED;
}

export const lotLockSchema = object({
  fields: listSchema(enum_(ListingField)),
  isLinkLocked: boolean(),
});

export type LotEdit = {
  address: string;
  appraisalValueInCents: number | null;
  bathroomCount: number | null;
  bedroomCount: number | null;
  city: string;
  description: string;
  floorNumber: number | null;
  kind: PropertyKind | null;
  link: string;
  neighborhood: string;
  parkingSpaceCount: number | null;
  priceInCents: number | null;
  privateAreaInSquareDecimeters: number | null;
  recordNumber: string;
  saleType: SaleType | null;
  state: string;
  totalAreaInSquareDecimeters: number | null;
};

export type LotLock = InferOutput<typeof lotLockSchema>;
