import type { Row } from '#source/adapters/database/database';
import type { CityPrice, GroupAssumptions } from '#source/application/stored-records';
import type { Lot, SavedSearch } from '#source/domain/lot';
import type { RecordReading } from '#source/domain/record-reading';
import { caixaPhotoUrl } from '#source/adapters/caixa/caixa-format';
import {
  enumArray,
  enumColumn,
  integerColumn,
  nullableEnumColumn,
  nullableIntegerColumn,
  nullableTextColumn,
  parseObject,
  textArray,
  textColumn,
} from '#source/adapters/database/rows';
import { SaleType } from '#source/domain/diligence';
import { isFromCaixa, LotSource, PropertyKind } from '#source/domain/lot';
import {
  emptyRecordReading,
  NoticeKind,
  RecordFlag,
  SaleObject,
} from '#source/domain/record-reading';

const OLD_NEIGHBORHOOD_KEY = 'district';

export function assumptionsFromJson(text: string): GroupAssumptions {
  const record: Row = parseObject(text);
  return {
    appraisalShareInBasisPoints: nullableIntegerColumn(record, 'appraisalShareInBasisPoints'),
    auctioneerCommissionInBasisPoints: nullableIntegerColumn(
      record,
      'auctioneerCommissionInBasisPoints',
    ),
    brokerageInBasisPoints: nullableIntegerColumn(record, 'brokerageInBasisPoints'),
    cityPrices: cityPricesOf(record.cityPrices),
    condominiumFeePerMonthInCents: nullableIntegerColumn(record, 'condominiumFeePerMonthInCents'),
    deedAndRegistrationInCents: nullableIntegerColumn(record, 'deedAndRegistrationInCents'),
    documentsInCents: nullableIntegerColumn(record, 'documentsInCents'),
    evictionFeesInCents: nullableIntegerColumn(record, 'evictionFeesInCents'),
    evictionInCents: nullableIntegerColumn(record, 'evictionInCents'),
    incomeTaxInBasisPoints: nullableIntegerColumn(record, 'incomeTaxInBasisPoints'),
    legalAdvisoryInBasisPoints: nullableIntegerColumn(record, 'legalAdvisoryInBasisPoints'),
    monthsToSale: nullableIntegerColumn(record, 'monthsToSale'),
    municipalPropertyTaxPerMonthInCents: nullableIntegerColumn(
      record,
      'municipalPropertyTaxPerMonthInCents',
    ),
    propertyTransferTaxInBasisPoints: nullableIntegerColumn(
      record,
      'propertyTransferTaxInBasisPoints',
    ),
    renovationInCents: nullableIntegerColumn(record, 'renovationInCents'),
    renovationPerSquareMeterInCents: nullableIntegerColumn(
      record,
      'renovationPerSquareMeterInCents',
    ),
    targetReturnInBasisPoints: nullableIntegerColumn(record, 'targetReturnInBasisPoints'),
  };
}

function cityPricesOf(value: unknown): ReadonlyArray<CityPrice> {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: ReadonlyArray<unknown> = value;
  const prices: CityPrice[] = [];
  for (const item of items) {
    if (typeof item !== 'object' || item == null) {
      continue;
    }
    const row: Row = { ...item };
    prices.push({
      city: textColumn(row, 'city'),
      neighborhood:
        nullableTextColumn(row, 'neighborhood') ??
        nullableTextColumn(row, OLD_NEIGHBORHOOD_KEY) ??
        '',
      pricePerSquareMeterInCents: integerColumn(row, 'pricePerSquareMeterInCents'),
      state: textColumn(row, 'state'),
    });
  }
  return prices;
}

export function lotFromJson(text: string): Lot {
  const record = parseObject(text);
  const source = enumColumn(Object.values(LotSource), record, 'source');
  const sourceIdentifier = textColumn(record, 'sourceIdentifier');
  return {
    address: textColumn(record, 'address'),
    appraisalValueInCents: nullableIntegerColumn(record, 'appraisalValueInCents'),
    bathroomCount: nullableIntegerColumn(record, 'bathroomCount'),
    bedroomCount: nullableIntegerColumn(record, 'bedroomCount'),
    city: nullableTextColumn(record, 'city'),
    description: textColumn(record, 'description'),
    discountInBasisPoints: nullableIntegerColumn(record, 'discountInBasisPoints'),
    floorNumber: nullableIntegerColumn(record, 'floorNumber'),
    hasElevator: typeof record.hasElevator === 'boolean' ? record.hasElevator : null,
    kind: enumColumn(Object.values(PropertyKind), record, 'kind'),
    link: textColumn(record, 'link'),
    neighborhood:
      typeof record.neighborhood === 'string'
        ? record.neighborhood
        : textColumn(record, OLD_NEIGHBORHOOD_KEY),
    parkingSpaceCount: nullableIntegerColumn(record, 'parkingSpaceCount'),
    photoLink: Object.hasOwn(record, 'photoLink')
      ? nullableTextColumn(record, 'photoLink')
      : savedPhotoLink(source, sourceIdentifier),
    priceInCents: nullableIntegerColumn(record, 'priceInCents'),
    privateAreaInSquareDecimeters: nullableIntegerColumn(record, 'privateAreaInSquareDecimeters'),
    recordNumber: typeof record.recordNumber === 'string' ? record.recordNumber : '',
    saleType: nullableEnumColumn(Object.values(SaleType), record, 'saleType'),
    source,
    sourceIdentifier,
    state: textColumn(record, 'state'),
    totalAreaInSquareDecimeters: nullableIntegerColumn(record, 'totalAreaInSquareDecimeters'),
  };
}

function savedPhotoLink(source: LotSource, sourceIdentifier: string): string | null {
  return isFromCaixa(source) ? caixaPhotoUrl(sourceIdentifier) : null;
}

export function savedSearchFromJson(text: string): SavedSearch {
  const record: Row = parseObject(text);
  return {
    cities: textArray(record, 'cities'),
    kinds: enumArray(Object.values(PropertyKind), record, 'kinds'),
    maximumPriceInCents: nullableIntegerColumn(record, 'maximumPriceInCents'),
    minimumDiscountInBasisPoints: nullableIntegerColumn(record, 'minimumDiscountInBasisPoints'),
    saleTypes: enumArray(Object.values(SaleType), record, 'saleTypes'),
    states: textArray(record, 'states'),
  };
}

export function recordReadingFromJson(text: string): RecordReading {
  const record: Row = parseObject(text);
  const empty = emptyRecordReading();
  const notified = record.isMortgageCreditorNotified;
  const debtorNotified = record.isDebtorNotified;
  const datesNotified = record.isDebtorToldOfDates;
  return {
    appraisalDate: nullableTextColumn(record, 'appraisalDate'),
    attachmentCount: nullableIntegerColumn(record, 'attachmentCount') ?? empty.attachmentCount,
    contractBalanceInCents: nullableIntegerColumn(record, 'contractBalanceInCents'),
    flags: Array.isArray(record.flags)
      ? enumArray(Object.values(RecordFlag), record, 'flags')
      : empty.flags,
    isDebtorNotified: typeof debtorNotified === 'boolean' ? debtorNotified : null,
    isDebtorToldOfDates: typeof datesNotified === 'boolean' ? datesNotified : null,
    isMortgageCreditorNotified: typeof notified === 'boolean' ? notified : null,
    noticeKind: nullableEnumColumn(Object.values(NoticeKind), record, 'noticeKind'),
    saleObject:
      nullableEnumColumn(Object.values(SaleObject), record, 'saleObject') ?? empty.saleObject,
    source: nullableTextColumn(record, 'source') ?? empty.source,
  };
}
