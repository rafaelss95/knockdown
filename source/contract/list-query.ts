import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { ListFilter } from '#source/application/list-filter';
import { isActiveOnly } from '#source/application/list-filter';
import { SaleType } from '#source/domain/diligence';
import { memberNamed } from '#source/domain/enum-member';
import { exactOrNull } from '#source/domain/exact-number';
import { MAXIMUM_LIST_LENGTH, textLimits, TextKind } from '#source/domain/field-limits';
import { FunnelColumn } from '#source/domain/funnel';
import { LotOrder } from '#source/domain/list-order';
import { isFloorNumber, normalizedPlaceName, PropertyKind } from '#source/domain/lot';
import { LotStatus, lotStatuses } from '#source/domain/lot-status';
import { stateCodes } from '#source/domain/place';
import { Verdict } from '#source/domain/verdict';

const DIGITS_PATTERN = /^\d+$/u;
const SPACE_PATTERN = /\s+/gu;

export { emptyListFilter, floorKindList, lotOrderList } from '#source/application/list-filter';
export { LotOrder } from '#source/domain/list-order';
export { LotStatus } from '#source/domain/lot-status';

export enum ListQueryName {
  AUCTION_DAYS = 'auctionDays',
  AWAITING_MY_VOTE = 'awaitingMyVote',
  BATHROOMS = 'bathrooms',
  BEDROOMS = 'bedrooms',
  CITY = 'city',
  COLUMN = 'column',
  ELEVATOR = 'elevator',
  FLOOR = 'floor',
  GROUND_FLOOR = 'groundFloor',
  KIND = 'kind',
  MAXIMUM_AREA = 'maximumArea',
  MAXIMUM_PRICE = 'maximumPrice',
  MINIMUM_AREA = 'minimumArea',
  MINIMUM_DISCOUNT = 'minimumDiscount',
  MINIMUM_PRICE = 'minimumPrice',
  NEIGHBORHOOD = 'neighborhood',
  OLD_NEIGHBORHOOD = 'district',
  OLD_STATUS = 'standing',
  ORDER = 'order',
  PAGE = 'page',
  PARKING = 'parking',
  SALE_TYPE = 'saleType',
  SEARCH = 'search',
  STATE = 'state',
  STATUS = 'status',
  UNKNOWN_KEPT = 'keepUnknown',
  VERDICT = 'verdict',
}

const FIRST_PAGE_NUMBER = 1;
const CHECKED_VALUE = 'true';
const CENTS_PER_REAL = 100;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const MAXIMUM_PERCENT = 100;

export function listQuery(filter: ListFilter, pageNumber = FIRST_PAGE_NUMBER): URLSearchParams {
  const query = new URLSearchParams();
  appendLabels(query, filter);
  appendRanges(query, filter);
  appendNumber(query, ListQueryName.BEDROOMS, filter.minimumBedroomCount, 1);
  appendNumber(query, ListQueryName.BATHROOMS, filter.minimumBathroomCount, 1);
  appendNumber(query, ListQueryName.PARKING, filter.minimumParkingSpaceCount, 1);
  appendNumber(query, ListQueryName.FLOOR, filter.floorNumber, 1);
  appendNumber(query, ListQueryName.AUCTION_DAYS, filter.auctionDayCount, 1);
  appendCheck(query, ListQueryName.ELEVATOR, filter.hasElevator);
  appendCheck(query, ListQueryName.UNKNOWN_KEPT, filter.isUnknownKept);
  appendCheck(query, ListQueryName.AWAITING_MY_VOTE, filter.isAwaitingMyVote);
  appendOrder(query, filter.order);
  if (pageNumber > FIRST_PAGE_NUMBER) {
    query.set(ListQueryName.PAGE, String(pageNumber));
  }
  return query;
}

function appendOrder(query: URLSearchParams, order: LotOrder): void {
  switch (order) {
    case LotOrder.AUCTION:
    case LotOrder.DISCOUNT:
    case LotOrder.NEWEST:
    case LotOrder.PRICE:
    case LotOrder.RETURN:
      query.set(ListQueryName.ORDER, order);
      break;
    case LotOrder.VERDICT:
      break;
  }
}

function appendLabels(query: URLSearchParams, filter: ListFilter): void {
  appendAll(query, ListQueryName.VERDICT, filter.verdicts);
  appendAll(query, ListQueryName.COLUMN, filter.columns);
  appendAll(query, ListQueryName.KIND, filter.kinds);
  appendAll(query, ListQueryName.SALE_TYPE, filter.saleTypes);
  if (!isActiveOnly(filter.statuses)) {
    appendAll(query, ListQueryName.STATUS, filter.statuses);
  }
  appendText(query, ListQueryName.STATE, filter.state);
  appendAll(query, ListQueryName.CITY, filter.cities);
  appendAll(query, ListQueryName.NEIGHBORHOOD, filter.neighborhoods);
  appendText(query, ListQueryName.SEARCH, filter.searchText.trim());
}

function appendRanges(query: URLSearchParams, filter: ListFilter): void {
  appendNumber(query, ListQueryName.MINIMUM_PRICE, filter.minimumPriceInCents, CENTS_PER_REAL);
  appendNumber(query, ListQueryName.MAXIMUM_PRICE, filter.maximumPriceInCents, CENTS_PER_REAL);
  appendNumber(
    query,
    ListQueryName.MINIMUM_AREA,
    filter.minimumAreaInSquareDecimeters,
    SQUARE_DECIMETERS_PER_SQUARE_METER,
  );
  appendNumber(
    query,
    ListQueryName.MAXIMUM_AREA,
    filter.maximumAreaInSquareDecimeters,
    SQUARE_DECIMETERS_PER_SQUARE_METER,
  );
  appendNumber(
    query,
    ListQueryName.MINIMUM_DISCOUNT,
    filter.minimumDiscountInBasisPoints,
    BASIS_POINTS_PER_PERCENT,
  );
}

export function listFilterFrom(query: URLSearchParams): ListFilter {
  return {
    auctionDayCount: wholeNumber(query, ListQueryName.AUCTION_DAYS, 1),
    cities: placeNames(query.getAll(ListQueryName.CITY)),
    columns: membersNamed(Object.values(FunnelColumn), query.getAll(ListQueryName.COLUMN)),
    floorNumber: floorFrom(query),
    hasElevator: query.get(ListQueryName.ELEVATOR) === CHECKED_VALUE,
    isAwaitingMyVote: query.get(ListQueryName.AWAITING_MY_VOTE) === CHECKED_VALUE,
    isUnknownKept: query.get(ListQueryName.UNKNOWN_KEPT) === CHECKED_VALUE,
    kinds: membersNamed(Object.values(PropertyKind), query.getAll(ListQueryName.KIND)),
    maximumAreaInSquareDecimeters: wholeNumber(
      query,
      ListQueryName.MAXIMUM_AREA,
      SQUARE_DECIMETERS_PER_SQUARE_METER,
    ),
    maximumPriceInCents: wholeNumber(query, ListQueryName.MAXIMUM_PRICE, CENTS_PER_REAL),
    minimumAreaInSquareDecimeters: wholeNumber(
      query,
      ListQueryName.MINIMUM_AREA,
      SQUARE_DECIMETERS_PER_SQUARE_METER,
    ),
    minimumBathroomCount: wholeNumber(query, ListQueryName.BATHROOMS, 1),
    minimumBedroomCount: wholeNumber(query, ListQueryName.BEDROOMS, 1),
    minimumDiscountInBasisPoints: percentNumber(query, ListQueryName.MINIMUM_DISCOUNT),
    minimumParkingSpaceCount: wholeNumber(query, ListQueryName.PARKING, 1),
    minimumPriceInCents: wholeNumber(query, ListQueryName.MINIMUM_PRICE, CENTS_PER_REAL),
    neighborhoods: neighborhoodsFrom(query),
    order: memberNamed(Object.values(LotOrder), query.get(ListQueryName.ORDER)) ?? LotOrder.VERDICT,
    saleTypes: membersNamed(Object.values(SaleType), query.getAll(ListQueryName.SALE_TYPE)),
    searchText: limitedText(query.get(ListQueryName.SEARCH) ?? '', TextKind.LINE),
    state: stateFrom(query),
    statuses: statusesFrom(query),
    verdicts: membersNamed(Object.values(Verdict), query.getAll(ListQueryName.VERDICT)),
  };
}

export function pageNumberFrom(query: URLSearchParams): number {
  const pageNumber = wholeNumber(query, ListQueryName.PAGE, 1) ?? FIRST_PAGE_NUMBER;
  return Math.max(pageNumber, FIRST_PAGE_NUMBER);
}

function appendAll(
  query: URLSearchParams,
  name: ListQueryName,
  values: ReadonlyArray<string>,
): void {
  for (const value of values) {
    query.append(name, value);
  }
}

function appendText(query: URLSearchParams, name: ListQueryName, text: string): void {
  if (text.trim().length > 0) {
    query.set(name, text);
  }
}

function appendNumber(
  query: URLSearchParams,
  name: ListQueryName,
  value: number | null,
  unit: number,
): void {
  if (value != null) {
    query.set(name, String(Math.round(value / unit)));
  }
}

function appendCheck(query: URLSearchParams, name: ListQueryName, isChecked: boolean): void {
  if (isChecked) {
    query.set(name, CHECKED_VALUE);
  }
}

function floorFrom(query: URLSearchParams): number | null {
  const floor = wholeNumber(query, ListQueryName.FLOOR, 1);
  if (floor != null) {
    return isFloorNumber(floor) ? floor : null;
  }
  return query.get(ListQueryName.GROUND_FLOOR) === CHECKED_VALUE ? 0 : null;
}

function stateFrom(query: URLSearchParams): string {
  const code = (query.get(ListQueryName.STATE) ?? '').trim().toUpperCase();
  return memberNamed(stateCodes, code) ?? '';
}

function percentNumber(query: URLSearchParams, name: ListQueryName): number | null {
  const percent = wholeNumber(query, name, 1);
  return percent == null || percent > MAXIMUM_PERCENT ? null : percent * BASIS_POINTS_PER_PERCENT;
}

function wholeNumber(query: URLSearchParams, name: ListQueryName, unit: number): number | null {
  const text = (query.get(name) ?? '').trim();
  const number = DIGITS_PATTERN.test(text) ? numberOrNull(text) : null;
  return number == null ? null : exactOrNull(number * unit);
}

function membersNamed<T extends string>(
  members: ReadonlyArray<T>,
  texts: ReadonlyArray<string>,
): ReadonlyArray<T> {
  const named: T[] = [];
  for (const text of texts) {
    const member = memberNamed(members, text);
    if (member == null || named.includes(member)) {
      continue;
    }
    named.push(member);
  }
  return named;
}

function neighborhoodsFrom(query: URLSearchParams): ReadonlyArray<string> {
  const named = placeNames(query.getAll(ListQueryName.NEIGHBORHOOD));
  return named.length > 0 ? named : placeNames(query.getAll(ListQueryName.OLD_NEIGHBORHOOD));
}

function placeNames(texts: ReadonlyArray<string>): ReadonlyArray<string> {
  const names: string[] = [];
  for (const text of texts.slice(0, MAXIMUM_LIST_LENGTH)) {
    const name = limitedText(text.replaceAll(SPACE_PATTERN, ' '), TextKind.LINE);
    const normalized = normalizedPlaceName(name);
    if (normalized.length === 0 || names.some((one) => normalizedPlaceName(one) === normalized)) {
      continue;
    }
    names.push(name);
  }
  return names;
}

function limitedText(text: string, kind: TextKind): string {
  return text.trim().slice(0, textLimits[kind].maximumLength).trim();
}

function statusesFrom(query: URLSearchParams): ReadonlyArray<LotStatus> {
  const texts = new Set(
    [query.getAll(ListQueryName.STATUS), query.getAll(ListQueryName.OLD_STATUS)].flat(),
  );
  const statuses: ReadonlyArray<LotStatus> = lotStatuses.filter((status: LotStatus) =>
    texts.has(status),
  );
  return statuses;
}

export function withActiveDefault(query: URLSearchParams): URLSearchParams {
  if (query.has(ListQueryName.STATUS) || query.has(ListQueryName.OLD_STATUS)) {
    return query;
  }
  const sent = new URLSearchParams(query);
  sent.append(ListQueryName.STATUS, LotStatus.ACTIVE);
  return sent;
}
