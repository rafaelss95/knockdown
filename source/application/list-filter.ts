import type { InferOutput } from 'valibot';
import { boolean, enum_, nullable, number, object, string } from 'valibot';
import type { OpportunityListItem } from '#source/application/opportunities';
import type { Lot } from '#source/domain/lot';
import type { KnownPlace } from '#source/domain/neighborhood';
import { statusOf } from '#source/application/opportunities';
import { DecisionOutcome } from '#source/domain/decision';
import { SaleType } from '#source/domain/diligence';
import { FunnelColumn } from '#source/domain/funnel';
import { LotOrder } from '#source/domain/list-order';
import { listSchema } from '#source/domain/list-schema';
import { areaOf, normalizedPlaceName, PropertyKind } from '#source/domain/lot';
import { LotStatus } from '#source/domain/lot-status';
import { Verdict, verdictRank } from '#source/domain/verdict';

const LOTS_PER_PAGE = 50;
const kindsWithFloors = [
  PropertyKind.APARTMENT,
  PropertyKind.COMMERCIAL,
  PropertyKind.HOUSE,
] as const;
const ASCENDING = 1;
const DESCENDING = -1;
const lotOrders = [
  LotOrder.VERDICT,
  LotOrder.AUCTION,
  LotOrder.RETURN,
  LotOrder.DISCOUNT,
  LotOrder.PRICE,
  LotOrder.NEWEST,
] as const;

export function lotOrderList(): ReadonlyArray<LotOrder> {
  return lotOrders;
}

export function floorKindList(): ReadonlyArray<PropertyKind> {
  return kindsWithFloors;
}

export function emptyListFilter(): ListFilter {
  return {
    auctionDayCount: null,
    cities: [],
    columns: [],
    floorNumber: null,
    hasElevator: false,
    isAwaitingMyVote: false,
    isUnknownKept: false,
    kinds: [],
    maximumAreaInSquareDecimeters: null,
    maximumPriceInCents: null,
    minimumAreaInSquareDecimeters: null,
    minimumBathroomCount: null,
    minimumBedroomCount: null,
    minimumDiscountInBasisPoints: null,
    minimumParkingSpaceCount: null,
    minimumPriceInCents: null,
    neighborhoods: [],
    order: LotOrder.VERDICT,
    saleTypes: [],
    searchText: '',
    state: '',
    statuses: [LotStatus.ACTIVE],
    verdicts: [],
  };
}

export function isActiveOnly(statuses: ReadonlyArray<LotStatus>): boolean {
  return statuses.length === 1 && statuses.includes(LotStatus.ACTIVE);
}

export function filterOpportunities(
  items: ReadonlyArray<OpportunityListItem>,
  filter: ListFilter,
): ReadonlyArray<OpportunityListItem> {
  return items.filter(
    (item) =>
      matchesLabels(item, filter) &&
      matchesLot(item.opportunity.lot, filter) &&
      matchesVote(item, filter) &&
      matchesRanges(item, filter),
  );
}

function matchesLot(lot: Lot, filter: ListFilter): boolean {
  return (
    matchesPlace(lot, filter) && isSearched(lot, filter.searchText) && matchesApartment(lot, filter)
  );
}

function matchesVote(item: OpportunityListItem, filter: ListFilter): boolean {
  return !filter.isAwaitingMyVote || isAwaitingVote(item);
}

function matchesLabels(
  { analysis, opportunity }: OpportunityListItem,
  filter: ListFilter,
): boolean {
  const { kind, saleType } = opportunity.lot;
  const isKindListed = isListed(kind, filter.kinds) && isListed(saleType, filter.saleTypes);
  return (
    isKindListed &&
    isListed(statusOf(opportunity), filter.statuses) &&
    isListed(opportunity.funnelColumn, filter.columns) &&
    isListed(analysis.judgment.verdict, filter.verdicts)
  );
}

function matchesPlace(lot: Lot, filter: ListFilter): boolean {
  return (
    isPlaceListed(lot.city, filter.cities) &&
    isPlaceListed(lot.neighborhood, filter.neighborhoods) &&
    (filter.state.length === 0 || lot.state.toUpperCase() === filter.state.toUpperCase())
  );
}

export function listRanges(items: ReadonlyArray<OpportunityListItem>): ListRanges {
  const prices: number[] = [];
  const areas: number[] = [];
  const discounts: number[] = [];
  for (const item of items) {
    const price = priceOf(item);
    if (price != null) {
      prices.push(price);
    }
    const area = areaOf(item.opportunity.lot);
    if (area != null) {
      areas.push(area);
    }
    const discount = item.opportunity.lot.discountInBasisPoints;
    if (discount != null) {
      discounts.push(discount);
    }
  }
  return {
    areaInSquareDecimeters: rangeOf(areas),
    discountInBasisPoints: rangeOf(discounts),
    priceInCents: rangeOf(prices),
  };
}

function rangeOf(values: ReadonlyArray<number>): NumberRange {
  let minimum: number | null = null;
  let maximum: number | null = null;
  for (const value of values) {
    minimum = minimum == null ? value : Math.min(minimum, value);
    maximum = maximum == null ? value : Math.max(maximum, value);
  }
  return { maximum: maximum ?? 0, minimum: minimum ?? 0 };
}

function matchesRanges(item: OpportunityListItem, filter: ListFilter): boolean {
  const { lot } = item.opportunity;
  const kept = filter.isUnknownKept;
  return (
    matchesPriceAndArea(item, filter) &&
    matchesRooms(lot, filter) &&
    isAtLeast(lot.discountInBasisPoints, filter.minimumDiscountInBasisPoints, kept) &&
    isAtMost(daysToAuction(item), filter.auctionDayCount, kept)
  );
}

function matchesPriceAndArea(item: OpportunityListItem, filter: ListFilter): boolean {
  const area = areaOf(item.opportunity.lot);
  const price = priceOf(item);
  const kept = filter.isUnknownKept;
  return (
    isAtLeast(price, filter.minimumPriceInCents, kept) &&
    isAtMost(price, filter.maximumPriceInCents, kept) &&
    isAtLeast(area, filter.minimumAreaInSquareDecimeters, kept) &&
    isAtMost(area, filter.maximumAreaInSquareDecimeters, kept)
  );
}

function matchesRooms(lot: Lot, filter: ListFilter): boolean {
  const kept = filter.isUnknownKept;
  return (
    isAtLeast(lot.bedroomCount, filter.minimumBedroomCount, kept) &&
    isAtLeast(lot.bathroomCount, filter.minimumBathroomCount, kept) &&
    isAtLeast(lot.parkingSpaceCount, filter.minimumParkingSpaceCount, kept)
  );
}

function matchesApartment(lot: Lot, filter: ListFilter): boolean {
  if (filter.floorNumber == null && !filter.hasElevator) {
    return true;
  }
  if (lot.kind == null || !floorKindList().includes(lot.kind)) {
    return false;
  }
  const isOnFloor =
    lot.floorNumber == null ? filter.isUnknownKept : lot.floorNumber === filter.floorNumber;
  const hasElevator = lot.hasElevator ?? filter.isUnknownKept;
  return (filter.floorNumber == null || isOnFloor) && (!filter.hasElevator || hasElevator);
}

export function isListed<T>(value: T | null, allowed: ReadonlyArray<T>): boolean {
  return allowed.length === 0 || (value != null && allowed.includes(value));
}

export function withKnownSpellings(
  filter: ListFilter,
  places: ReadonlyArray<KnownPlace>,
): ListFilter {
  return {
    ...filter,
    cities: knownSpellings(
      filter.cities,
      places.map((place) => place.city),
    ),
    neighborhoods: knownSpellings(
      filter.neighborhoods,
      places.flatMap((place) => place.neighborhoods),
    ),
  };
}

function knownSpellings(
  chosen: ReadonlyArray<string>,
  known: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const spellings = new Map<string, string>();
  for (const name of known) {
    spellings.set(normalizedPlaceName(name), name);
  }
  const names: string[] = [];
  for (const name of chosen) {
    const spelling = spellings.get(normalizedPlaceName(name)) ?? name;
    if (names.includes(spelling)) {
      continue;
    }
    names.push(spelling);
  }
  return names;
}

function isPlaceListed(name: string | null, chosen: ReadonlyArray<string>): boolean {
  if (chosen.length === 0) {
    return true;
  }
  const normalized = normalizedPlaceName(name ?? '');
  return normalized.length > 0 && chosen.some((one) => normalizedPlaceName(one) === normalized);
}

function isSearched(lot: Lot, searchText: string): boolean {
  const searched = [lot.sourceIdentifier, lot.neighborhood, lot.recordNumber];
  return searched.some((text) => contains(text, searchText));
}

function contains(text: string, part: string): boolean {
  const wanted = normalizedPlaceName(part);
  return wanted.length === 0 || normalizedPlaceName(text).includes(wanted);
}

function isAtLeast(value: number | null, minimum: number | null, isUnknownKept: boolean): boolean {
  if (minimum == null) {
    return true;
  }
  return value == null ? isUnknownKept : value >= minimum;
}

function isAtMost(value: number | null, maximum: number | null, isUnknownKept: boolean): boolean {
  if (maximum == null) {
    return true;
  }
  return value == null ? isUnknownKept : value <= maximum;
}

export function sortedLots(
  items: ReadonlyArray<OpportunityListItem>,
  order: LotOrder,
): ReadonlyArray<OpportunityListItem> {
  return items.toSorted(
    (one, other) =>
      firstComparison(one, other, order) ||
      byVerdict(one, other) ||
      compareNumbers(daysToAuction(one), daysToAuction(other), ASCENDING),
  );
}

function firstComparison(
  one: OpportunityListItem,
  other: OpportunityListItem,
  order: LotOrder,
): number {
  switch (order) {
    case LotOrder.AUCTION:
      return compareNumbers(daysToAuction(one), daysToAuction(other), ASCENDING);
    case LotOrder.DISCOUNT:
      return compareNumbers(
        one.opportunity.lot.discountInBasisPoints,
        other.opportunity.lot.discountInBasisPoints,
        DESCENDING,
      );
    case LotOrder.NEWEST:
      return other.opportunity.createdAt.localeCompare(one.opportunity.createdAt);
    case LotOrder.PRICE:
      return compareNumbers(priceOf(one), priceOf(other), ASCENDING);
    case LotOrder.RETURN:
      return compareNumbers(
        one.analysis.judgment.returnOnTotalCostInBasisPoints,
        other.analysis.judgment.returnOnTotalCostInBasisPoints,
        DESCENDING,
      );
    case LotOrder.VERDICT:
      return 0;
  }
}

function byVerdict(one: OpportunityListItem, other: OpportunityListItem): number {
  return (
    verdictRank(one.analysis.judgment.verdict) - verdictRank(other.analysis.judgment.verdict) ||
    Number(one.analysis.stageWait != null) - Number(other.analysis.stageWait != null)
  );
}

function compareNumbers(one: number | null, other: number | null, direction: number): number {
  if (one == null || other == null) {
    return Number(one == null) - Number(other == null);
  }
  return (one - other) * direction;
}

function daysToAuction(item: OpportunityListItem): number | null {
  return item.analysis.upcomingStage?.dayCount ?? null;
}

function priceOf(item: OpportunityListItem): number | null {
  return item.analysis.judgment.bidInCents ?? item.opportunity.lot.priceInCents;
}

export function pageOf<T>(items: ReadonlyArray<T>, requestedPageNumber: number): ListPage<T> {
  const pageCount = Math.max(1, Math.ceil(items.length / LOTS_PER_PAGE));
  const pageNumber = Math.min(Math.max(1, requestedPageNumber), pageCount);
  const start = (pageNumber - 1) * LOTS_PER_PAGE;
  return { items: items.slice(start, start + LOTS_PER_PAGE), pageCount, pageNumber };
}

function isAwaitingVote(item: OpportunityListItem): boolean {
  return item.myTriageChoice == null && item.triage.outcome === DecisionOutcome.OPEN;
}

export const listFilterSchema = object({
  auctionDayCount: nullable(number()),
  cities: listSchema(string()),
  columns: listSchema(enum_(FunnelColumn)),
  floorNumber: nullable(number()),
  hasElevator: boolean(),
  isAwaitingMyVote: boolean(),
  isUnknownKept: boolean(),
  kinds: listSchema(enum_(PropertyKind)),
  maximumAreaInSquareDecimeters: nullable(number()),
  maximumPriceInCents: nullable(number()),
  minimumAreaInSquareDecimeters: nullable(number()),
  minimumBathroomCount: nullable(number()),
  minimumBedroomCount: nullable(number()),
  minimumDiscountInBasisPoints: nullable(number()),
  minimumParkingSpaceCount: nullable(number()),
  minimumPriceInCents: nullable(number()),
  neighborhoods: listSchema(string()),
  order: enum_(LotOrder),
  saleTypes: listSchema(enum_(SaleType)),
  searchText: string(),
  state: string(),
  statuses: listSchema(enum_(LotStatus)),
  verdicts: listSchema(enum_(Verdict)),
});
const numberRangeSchema = object({ maximum: number(), minimum: number() });
export const listRangesSchema = object({
  areaInSquareDecimeters: numberRangeSchema,
  discountInBasisPoints: numberRangeSchema,
  priceInCents: numberRangeSchema,
});

export type ListFilter = InferOutput<typeof listFilterSchema>;

export type ListPage<T> = { items: ReadonlyArray<T>; pageCount: number; pageNumber: number };

export type ListRanges = InferOutput<typeof listRangesSchema>;

type NumberRange = InferOutput<typeof numberRangeSchema>;
