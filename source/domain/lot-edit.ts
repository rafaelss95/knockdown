import type { SaleType } from '#source/domain/diligence';
import type { Lot } from '#source/domain/lot';
import { ListingField } from '#source/domain/listing-reading';
import { LotField, LotSource, PropertyKind } from '#source/domain/lot';

export enum LotEditProblem {
  LOCKED = 'locked',
}

export function editedLot(lot: Lot, edit: LotEdit): Lot {
  return {
    ...lot,
    address: edit.address,
    appraisalValueInCents: edit.appraisalValueInCents,
    bathroomCount: edit.bathroomCount,
    bedroomCount: edit.bedroomCount,
    city: edit.city.length === 0 ? null : edit.city,
    description: edit.description,
    floorNumber: edit.floorNumber,
    kind: edit.kind ?? lot.kind,
    link: edit.link,
    neighborhood: edit.neighborhood,
    parkingSpaceCount: edit.parkingSpaceCount,
    priceInCents: edit.priceInCents,
    privateAreaInSquareDecimeters: edit.privateAreaInSquareDecimeters,
    recordNumber: edit.recordNumber,
    saleType: edit.saleType,
    state: edit.state,
    totalAreaInSquareDecimeters: edit.totalAreaInSquareDecimeters,
  };
}

export function changedLotFields(before: Lot, after: Lot): readonly ListingField[] {
  return Object.values(ListingField).filter(
    (field) => listingValueOf(before, field) !== listingValueOf(after, field),
  );
}

export function lockedLotFields(lot: Lot): readonly ListingField[] {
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

export function recordedFieldsOf(fields: readonly ListingField[]): readonly LotField[] {
  const recorded: LotField[] = [];
  for (const field of fields) {
    const lotField = lotFieldOf(field);
    if (lotField != null) {
      recorded.push(lotField);
    }
  }
  return recorded;
}

function lotFieldOf(field: ListingField): LotField | null {
  switch (field) {
    case ListingField.ADDRESS:
    case ListingField.BEDROOMS:
    case ListingField.CITY:
    case ListingField.DESCRIPTION:
    case ListingField.KIND:
    case ListingField.NEIGHBORHOOD:
    case ListingField.PARKING:
    case ListingField.RECORD_NUMBER:
    case ListingField.STATE:
      return null;
    case ListingField.APPRAISAL:
      return LotField.APPRAISAL_VALUE;
    case ListingField.BATHROOMS:
      return LotField.BATHROOMS;
    case ListingField.FLOOR:
      return LotField.FLOOR;
    case ListingField.PRICE:
      return LotField.PRICE;
    case ListingField.PRIVATE_AREA:
      return LotField.PRIVATE_AREA;
    case ListingField.SALE_TYPE:
      return LotField.SALE_TYPE;
    case ListingField.TOTAL_AREA:
      return LotField.TOTAL_AREA;
  }
}

function listingValueOf(lot: Lot, field: ListingField): number | string | null {
  switch (field) {
    case ListingField.ADDRESS:
      return lot.address;
    case ListingField.APPRAISAL:
      return lot.appraisalValueInCents;
    case ListingField.BATHROOMS:
      return lot.bathroomCount;
    case ListingField.BEDROOMS:
      return lot.bedroomCount;
    case ListingField.CITY:
      return lot.city;
    case ListingField.DESCRIPTION:
      return lot.description;
    case ListingField.FLOOR:
      return lot.floorNumber;
    case ListingField.KIND:
      return lot.kind;
    case ListingField.NEIGHBORHOOD:
      return lot.neighborhood;
    case ListingField.PARKING:
      return lot.parkingSpaceCount;
    case ListingField.PRICE:
      return lot.priceInCents;
    case ListingField.PRIVATE_AREA:
      return lot.privateAreaInSquareDecimeters;
    case ListingField.RECORD_NUMBER:
      return lot.recordNumber;
    case ListingField.SALE_TYPE:
      return lot.saleType;
    case ListingField.STATE:
      return lot.state;
    case ListingField.TOTAL_AREA:
      return lot.totalAreaInSquareDecimeters;
  }
}

function isFilled(value: number | string | null): boolean {
  return value != null && value !== '' && value !== PropertyKind.UNIDENTIFIED;
}

export type LotEdit = {
  readonly address: string;
  readonly appraisalValueInCents: number | null;
  readonly bathroomCount: number | null;
  readonly bedroomCount: number | null;
  readonly city: string;
  readonly description: string;
  readonly floorNumber: number | null;
  readonly kind: PropertyKind | null;
  readonly link: string;
  readonly neighborhood: string;
  readonly parkingSpaceCount: number | null;
  readonly priceInCents: number | null;
  readonly privateAreaInSquareDecimeters: number | null;
  readonly recordNumber: string;
  readonly saleType: SaleType | null;
  readonly state: string;
  readonly totalAreaInSquareDecimeters: number | null;
};

export type LotLock = { readonly fields: readonly ListingField[]; readonly isLinkLocked: boolean };
