import type { Row } from "#source/adapters/database/database.ts";
import type { GroupAssumptions } from "#source/application/ports.ts";
import type { Lot, SavedSearch } from "#source/domain/lot.ts";
import {
  enumArray,
  enumMember,
  nullableEnumColumn,
  nullableIntegerColumn,
  nullableTextColumn,
  parseObject,
  textArray,
  textColumn,
} from "#source/adapters/database/rows.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { LotSource, PropertyKind } from "#source/domain/lot.ts";

export function assumptionsFromJson(text: string): GroupAssumptions {
  const record: Row = parseObject(text);
  return {
    appraisalShareInBasisPoints: nullableIntegerColumn(record, "appraisalShareInBasisPoints"),
    auctioneerCommissionInBasisPoints: nullableIntegerColumn(
      record,
      "auctioneerCommissionInBasisPoints",
    ),
    brokerageInBasisPoints: nullableIntegerColumn(record, "brokerageInBasisPoints"),
    condominiumFeePerMonthInCents: nullableIntegerColumn(record, "condominiumFeePerMonthInCents"),
    deedAndRegistrationInCents: nullableIntegerColumn(record, "deedAndRegistrationInCents"),
    incomeTaxInBasisPoints: nullableIntegerColumn(record, "incomeTaxInBasisPoints"),
    monthsToSale: nullableIntegerColumn(record, "monthsToSale"),
    municipalPropertyTaxPerMonthInCents: nullableIntegerColumn(
      record,
      "municipalPropertyTaxPerMonthInCents",
    ),
    propertyTransferTaxInBasisPoints: nullableIntegerColumn(
      record,
      "propertyTransferTaxInBasisPoints",
    ),
    renovationInCents: nullableIntegerColumn(record, "renovationInCents"),
    targetReturnInBasisPoints: nullableIntegerColumn(record, "targetReturnInBasisPoints"),
  };
}

export function lotFromJson(text: string): Lot {
  const record = parseObject(text);
  return {
    address: textColumn(record, "address"),
    appraisalValueInCents: nullableIntegerColumn(record, "appraisalValueInCents"),
    bedroomCount: nullableIntegerColumn(record, "bedroomCount"),
    city: nullableTextColumn(record, "city"),
    description: textColumn(record, "description"),
    discountInBasisPoints: nullableIntegerColumn(record, "discountInBasisPoints"),
    district: textColumn(record, "district"),
    kind: enumMember(Object.values(PropertyKind), textColumn(record, "kind")),
    link: textColumn(record, "link"),
    parkingSpaceCount: nullableIntegerColumn(record, "parkingSpaceCount"),
    priceInCents: nullableIntegerColumn(record, "priceInCents"),
    privateAreaInSquareDecimeters: nullableIntegerColumn(record, "privateAreaInSquareDecimeters"),
    saleType: nullableEnumColumn(Object.values(SaleType), record, "saleType"),
    source: enumMember(Object.values(LotSource), textColumn(record, "source")),
    sourceIdentifier: textColumn(record, "sourceIdentifier"),
    state: textColumn(record, "state"),
    totalAreaInSquareDecimeters: nullableIntegerColumn(record, "totalAreaInSquareDecimeters"),
  };
}

export function savedSearchFromJson(text: string): SavedSearch {
  const record: Row = parseObject(text);
  return {
    cities: textArray(record, "cities"),
    kinds: enumArray(Object.values(PropertyKind), record, "kinds"),
    maximumPriceInCents: nullableIntegerColumn(record, "maximumPriceInCents"),
    minimumDiscountInBasisPoints: nullableIntegerColumn(record, "minimumDiscountInBasisPoints"),
    saleTypes: enumArray(Object.values(SaleType), record, "saleTypes"),
    states: textArray(record, "states"),
  };
}
