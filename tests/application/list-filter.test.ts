import { expect, test } from 'vitest';
import type { ListFilter } from '#source/application/list-filter';
import type { OpportunityListItem } from '#source/application/opportunities';
import type { Lot } from '#source/domain/lot';
import { moveCard } from '#source/application/funnel-moves';
import {
  emptyListFilter,
  filterOpportunities,
  pageOf,
  sortedLots,
  withKnownSpellings,
} from '#source/application/list-filter';
import { listOpportunities } from '#source/application/opportunities';
import { castVote } from '#source/application/votes';
import { DecisionSubject, VoteChoice } from '#source/domain/decision';
import { SaleType } from '#source/domain/diligence';
import { FunnelColumn } from '#source/domain/funnel';
import { LotOrder } from '#source/domain/list-order';
import { PropertyKind } from '#source/domain/lot';
import { Verdict } from '#source/domain/verdict';
import { nearbyCity, sampleCity, sampleNeighborhood } from '#tests/support/fake';
import { importLots, partnerGroup } from '#tests/support/lot-setup';
import { sampleLot } from '#tests/support/ports';

const LONG_LIST_COUNT = 120;
const LOTS_PER_PAGE = 50;
const LAST_PAGE_NUMBER = 3;
const LATER_DAY_COUNT = 9;
const LAND_AREA_IN_SQUARE_DECIMETERS = 25_000;
const SMALL_AREA_IN_SQUARE_DECIMETERS = 1000;
const MIDDLE_DISCOUNT = 3000;
const LOW_RETURN = 800;
const HIGH_RETURN = 2500;
const LOW_DISCOUNT = 2000;
const HIGH_DISCOUNT = 4500;
const LOW_PRICE = 9_000_000;
const HIGH_PRICE = 15_000_000;

async function listedLots(): Promise<ListedLots> {
  const { group, owner, ports } = await partnerGroup();
  await importLots(ports, owner, group.id, {
    lots: [
      sampleLot({ city: sampleCity, kind: PropertyKind.APARTMENT, sourceIdentifier: 'apartment' }),
      sampleLot({ city: nearbyCity, kind: PropertyKind.HOUSE, sourceIdentifier: 'house' }),
      sampleLot({ city: null, kind: PropertyKind.LAND, sourceIdentifier: 'land' }),
    ],
    origin: 'list.csv',
  });
  const [apartment, , land] = await ports.opportunities.forGroup(group.id);
  await castVote(ports, owner, apartment?.id ?? '', {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.TRIAGE,
  });
  await moveCard(ports, owner, land?.id ?? '', { reason: '', to: FunnelColumn.IN_ANALYSIS });
  const [first, second, third] = await listOpportunities(ports, owner, group.id);
  if (first == null || second == null || third == null) {
    throw new RangeError('the import creates three lots');
  }
  return [first, second, third];
}

function identifiers(items: ReadonlyArray<OpportunityListItem>): string[] {
  return items.map((item) => item.opportunity.lot.sourceIdentifier);
}

test('keeps every lot when no filter is set', async () => {
  const items = await listedLots();
  const emptyFilter = emptyListFilter();
  expect(identifiers(filterOpportunities(items, emptyFilter))).toStrictEqual([
    'apartment',
    'house',
    'land',
  ]);
});

test('leaves the archived lots out when no filter is set', async () => {
  const [apartment, house, land] = await listedLots();
  const archived = {
    ...house,
    opportunity: {
      ...house.opportunity,
      archive: { archivedAt: '2026-12-20T12:00:00.000Z', archivedBy: 'owner' },
    },
  };
  const emptyFilter = emptyListFilter();
  expect(identifiers(filterOpportunities([apartment, archived, land], emptyFilter))).toStrictEqual([
    'apartment',
    'land',
  ]);
});

test('filters the list by column, kind, cities, and the lots waiting for my vote', async () => {
  const items = await listedLots();
  const emptyFilter = emptyListFilter();
  const filtered = (filter: Partial<ListFilter>): string[] =>
    identifiers(filterOpportunities(items, { ...emptyFilter, ...filter }));
  expect(filtered({ columns: [FunnelColumn.IN_ANALYSIS] })).toStrictEqual(['land']);
  expect(filtered({ kinds: [PropertyKind.HOUSE] })).toStrictEqual(['house']);
  expect(filtered({ kinds: [PropertyKind.HOUSE, PropertyKind.LAND] })).toStrictEqual([
    'house',
    'land',
  ]);
  expect(filtered({ cities: [nearbyCity.toLowerCase()] })).toStrictEqual(['house']);
  expect(filtered({ cities: [sampleCity.toUpperCase()] })).toStrictEqual(['apartment']);
  expect(filtered({ cities: [nearbyCity, sampleCity] })).toStrictEqual(['apartment', 'house']);
  expect(filtered({ cities: [sampleCity.slice(0, -1)] })).toStrictEqual([]);
  expect(filtered({ isAwaitingMyVote: true })).toStrictEqual(['house', 'land']);
  expect(filtered({ cities: [nearbyCity], kinds: [PropertyKind.LAND] })).toStrictEqual([]);
});

async function variedLots(): Promise<ReadonlyArray<OpportunityListItem>> {
  const [apartment, house, land] = await listedLots();
  return [
    withLot(judged(apartment, Verdict.WORTHWHILE), {
      bathroomCount: 2,
      neighborhood: sampleNeighborhood,
    }),
    withLot(dated(judged(house, Verdict.LOSS), LATER_DAY_COUNT), {
      bathroomCount: 1,
      bedroomCount: 3,
      discountInBasisPoints: LOW_DISCOUNT,
      neighborhood: 'Centro',
      saleType: SaleType.JUDICIAL,
    }),
    withLot(priced(land, HIGH_PRICE), {
      bedroomCount: null,
      neighborhood: 'Mosqueiro',
      privateAreaInSquareDecimeters: null,
      recordNumber: '12.345',
      totalAreaInSquareDecimeters: LAND_AREA_IN_SQUARE_DECIMETERS,
    }),
  ];
}

test('filters by verdict, sale type, neighborhoods, price, area, discount, rooms, and auction', async () => {
  const lots = await variedLots();
  const emptyFilter = emptyListFilter();
  const filtered = (filter: Partial<ListFilter>): string[] =>
    identifiers(filterOpportunities(lots, { ...emptyFilter, ...filter }));
  expect(filtered({ verdicts: [Verdict.WORTHWHILE, Verdict.LOSS] })).toStrictEqual([
    'apartment',
    'house',
  ]);
  expect(filtered({ saleTypes: [SaleType.JUDICIAL] })).toStrictEqual(['house']);
  expect(filtered({ neighborhoods: [sampleNeighborhood.toLowerCase()] })).toStrictEqual([
    'apartment',
  ]);
  expect(filtered({ neighborhoods: ['centro', sampleNeighborhood] })).toStrictEqual([
    'apartment',
    'house',
  ]);
  expect(filtered({ searchText: sampleNeighborhood.slice(0, -1) })).toStrictEqual(['apartment']);
  expect(filtered({ searchText: 'HOUS' })).toStrictEqual(['house']);
  expect(filtered({ searchText: '12.345' })).toStrictEqual(['land']);
  expect(filtered({ searchText: 'inexistente' })).toStrictEqual([]);
  expect(filtered({ minimumPriceInCents: HIGH_PRICE })).toStrictEqual(['land']);
  expect(filtered({ maximumPriceInCents: LOW_PRICE })).toStrictEqual(['apartment', 'house']);
  expect(filtered({ minimumAreaInSquareDecimeters: LAND_AREA_IN_SQUARE_DECIMETERS })).toStrictEqual(
    ['land'],
  );
  expect(
    filtered({ maximumAreaInSquareDecimeters: SMALL_AREA_IN_SQUARE_DECIMETERS }),
  ).toStrictEqual([]);
  expect(filtered({ minimumDiscountInBasisPoints: MIDDLE_DISCOUNT })).toStrictEqual([
    'apartment',
    'land',
  ]);
  expect(filtered({ minimumBedroomCount: 3 })).toStrictEqual(['house']);
  expect(filtered({ isUnknownKept: true, minimumBedroomCount: 3 })).toStrictEqual([
    'house',
    'land',
  ]);
  expect(filtered({ minimumBathroomCount: 2 })).toStrictEqual(['apartment']);
  expect(filtered({ auctionDayCount: LATER_DAY_COUNT })).toStrictEqual(['house']);
  expect(filtered({ auctionDayCount: 1 })).toStrictEqual([]);
});

test('keeps only lots on the chosen floor or with an elevator when asked', async () => {
  const [apartment, house] = await listedLots();
  const ground = withLot(apartment, {
    floorNumber: 0,
    hasElevator: false,
    sourceIdentifier: 'ground',
  });
  const high = withLot(apartment, { floorNumber: 7, hasElevator: true, sourceIdentifier: 'high' });
  const unknown = withLot(apartment, {
    floorNumber: null,
    hasElevator: null,
    sourceIdentifier: 'unknown',
  });
  const lots = [ground, high, unknown, house];
  const emptyFilter = emptyListFilter();
  const filtered = (filter: Partial<ListFilter>): string[] =>
    identifiers(filterOpportunities(lots, { ...emptyFilter, ...filter }));
  expect(filtered({ floorNumber: 0 })).toStrictEqual(['ground']);
  expect(filtered({ floorNumber: 7 })).toStrictEqual(['high']);
  expect(filtered({ floorNumber: 7, isUnknownKept: true })).toStrictEqual(['high', 'unknown']);
  expect(filtered({ hasElevator: true })).toStrictEqual(['high']);
  expect(filtered({ hasElevator: true, isUnknownKept: true })).toStrictEqual([
    'high',
    'unknown',
    'house',
  ]);
  expect(filtered({ floorNumber: 0, hasElevator: true })).toStrictEqual([]);
});

function withLot(item: OpportunityListItem, lot: Partial<Lot>): OpportunityListItem {
  return {
    ...item,
    opportunity: { ...item.opportunity, lot: { ...item.opportunity.lot, ...lot } },
  };
}

test('splits a long list into pages of fifty and keeps the page inside the list', () => {
  const items = Array.from({ length: LONG_LIST_COUNT }, (_item, index) => index);
  const first = pageOf(items, 1);
  const last = pageOf(items, LAST_PAGE_NUMBER);
  expect({ count: first.items.length, pageCount: first.pageCount }).toStrictEqual({
    count: LOTS_PER_PAGE,
    pageCount: LAST_PAGE_NUMBER,
  });
  expect(last.items).toStrictEqual(items.slice(LOTS_PER_PAGE * (LAST_PAGE_NUMBER - 1)));
  expect(pageOf(items, 0).pageNumber).toBe(1);
  expect(pageOf(items, LAST_PAGE_NUMBER + 1).pageNumber).toBe(LAST_PAGE_NUMBER);
  expect(pageOf([], 1)).toStrictEqual({ items: [], pageCount: 1, pageNumber: 1 });
});

test('lists worthwhile lots first and losses last, then the nearest auction first', async () => {
  const [apartment, house, land] = await listedLots();
  const loss = judged(apartment, Verdict.LOSS);
  const incomplete = judged(house, Verdict.INCOMPLETE);
  const worthwhile = judged(land, Verdict.WORTHWHILE);
  expect(identifiers(sortedLots([loss, incomplete, worthwhile], LotOrder.VERDICT))).toStrictEqual([
    'land',
    'house',
    'apartment',
  ]);
  const tiedApartment = judged(apartment, Verdict.INCOMPLETE);
  const tiedHouse = incomplete;
  const tiedLand = judged(land, Verdict.INCOMPLETE);
  expect(
    identifiers(sortedLots([tiedApartment, tiedHouse, tiedLand], LotOrder.VERDICT)),
  ).toStrictEqual(['apartment', 'house', 'land']);
  const oldest = dated(tiedLand, LATER_DAY_COUNT);
  const newer = dated(tiedApartment, 1);
  expect(identifiers(sortedLots([tiedHouse, oldest, newer], LotOrder.VERDICT))).toStrictEqual([
    'apartment',
    'land',
    'house',
  ]);
});

test('sorts by the auction or the return', async () => {
  const [apartment, house, land] = await listedLots();
  const auctions = [
    judged(house, Verdict.WORTHWHILE),
    dated(land, LATER_DAY_COUNT),
    dated(apartment, 1),
  ];
  expect(identifiers(sortedLots(auctions, LotOrder.AUCTION))).toStrictEqual([
    'apartment',
    'land',
    'house',
  ]);
  const returns = [
    returning(apartment, null),
    returning(house, LOW_RETURN),
    returning(land, HIGH_RETURN),
  ];
  expect(identifiers(sortedLots(returns, LotOrder.RETURN))).toStrictEqual([
    'land',
    'house',
    'apartment',
  ]);
});

test('sorts by the discount, the price, or the newest', async () => {
  const [apartment, house, land] = await listedLots();
  const discounts = [
    discounted(apartment, LOW_DISCOUNT),
    discounted(house, null),
    discounted(land, HIGH_DISCOUNT),
  ];
  expect(identifiers(sortedLots(discounts, LotOrder.DISCOUNT))).toStrictEqual([
    'land',
    'apartment',
    'house',
  ]);
  const prices = [priced(apartment, HIGH_PRICE), priced(house, LOW_PRICE), priced(land, null)];
  expect(identifiers(sortedLots(prices, LotOrder.PRICE))).toStrictEqual([
    'house',
    'apartment',
    'land',
  ]);
  const created = [
    {
      ...apartment,
      opportunity: { ...apartment.opportunity, createdAt: '2026-12-01T10:00:00.000Z' },
    },
    { ...house, opportunity: { ...house.opportunity, createdAt: '2026-12-03T10:00:00.000Z' } },
    { ...land, opportunity: { ...land.opportunity, createdAt: '2026-12-02T10:00:00.000Z' } },
  ];
  expect(identifiers(sortedLots(created, LotOrder.NEWEST))).toStrictEqual([
    'house',
    'land',
    'apartment',
  ]);
});

function judged(item: OpportunityListItem, verdict: Verdict): OpportunityListItem {
  return {
    ...item,
    analysis: { ...item.analysis, judgment: { ...item.analysis.judgment, verdict } },
  };
}

function returning(
  item: OpportunityListItem,
  returnInBasisPoints: number | null,
): OpportunityListItem {
  return {
    ...item,
    analysis: {
      ...item.analysis,
      judgment: { ...item.analysis.judgment, returnOnTotalCostInBasisPoints: returnInBasisPoints },
    },
  };
}

function discounted(
  item: OpportunityListItem,
  discountInBasisPoints: number | null,
): OpportunityListItem {
  return {
    ...item,
    opportunity: { ...item.opportunity, lot: { ...item.opportunity.lot, discountInBasisPoints } },
  };
}

function priced(item: OpportunityListItem, priceInCents: number | null): OpportunityListItem {
  return {
    ...item,
    analysis: { ...item.analysis, judgment: { ...item.analysis.judgment, bidInCents: null } },
    opportunity: { ...item.opportunity, lot: { ...item.opportunity.lot, priceInCents } },
  };
}

function dated(item: OpportunityListItem, dayCount: number): OpportunityListItem {
  return {
    ...item,
    analysis: {
      ...item.analysis,
      upcomingStage: {
        dayCount,
        minimumPriceInCents: null,
        stageNumber: 1,
        startsAt: null,
        startsOn: '2026-12-20',
      },
    },
  };
}

test('sends the chosen places back in the spelling the lots use', () => {
  const places = [{ city: sampleCity, neighborhoods: ['Centro', sampleNeighborhood], state: 'TO' }];
  const emptyFilter = emptyListFilter();
  const filter = {
    ...emptyFilter,
    cities: [sampleCity.toUpperCase(), sampleCity, nearbyCity],
    neighborhoods: ['CENTRO'],
  };
  expect(withKnownSpellings(filter, places)).toMatchObject({
    cities: [sampleCity, nearbyCity],
    neighborhoods: ['Centro'],
  });
});

type ListedLots = readonly [OpportunityListItem, OpportunityListItem, OpportunityListItem];
