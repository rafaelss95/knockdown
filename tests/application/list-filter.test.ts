import { expect, test } from 'vitest';
import type { ListFilter } from '#source/application/list-filter';
import type { OpportunityListItem } from '#source/application/opportunities';
import type { Lot } from '#source/domain/lot';
import { moveCard } from '#source/application/funnel-moves';
import {
  emptyListFilter,
  filterOpportunities,
  isFiltering,
  pageOf,
  sortedLots,
  withKnownSpellings,
} from '#source/application/list-filter';
import { importLots } from '#source/application/list-import';
import { listOpportunities } from '#source/application/opportunities';
import { castVote } from '#source/application/votes';
import { DecisionSubject, VoteChoice } from '#source/domain/decision';
import { SaleType } from '#source/domain/diligence';
import { FunnelColumn } from '#source/domain/funnel';
import { LotOrder } from '#source/domain/list-order';
import { PropertyKind } from '#source/domain/lot';
import { Verdict } from '#source/domain/verdict';
import { nearbyCity, sampleCity, sampleNeighborhood } from '#tests/support/fake';
import { partnerGroup } from '#tests/support/lot-setup';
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

async function listedLots(): Promise<OpportunityListItem[]> {
  const { group, owner, ports } = await partnerGroup();
  await importLots(
    ports,
    owner,
    group.id,
    [
      sampleLot({ city: sampleCity, kind: PropertyKind.APARTMENT, sourceIdentifier: 'apartment' }),
      sampleLot({ city: nearbyCity, kind: PropertyKind.HOUSE, sourceIdentifier: 'house' }),
      sampleLot({ city: null, kind: PropertyKind.LAND, sourceIdentifier: 'land' }),
    ],
    'list.csv',
  );
  const [apartment, , land] = await ports.opportunities.forGroup(group.id);
  await castVote(ports, owner, apartment?.id ?? '', DecisionSubject.TRIAGE, VoteChoice.FOR);
  await moveCard(ports, owner, land?.id ?? '', FunnelColumn.IN_ANALYSIS, '');
  return listOpportunities(ports, owner, group.id);
}

function identifiers(items: readonly OpportunityListItem[]): string[] {
  return items.map((item) => item.opportunity.lot.sourceIdentifier);
}

test('keeps every lot when no filter is set', async () => {
  const items = await listedLots();
  expect(isFiltering(emptyListFilter())).toBe(false);
  expect(identifiers(filterOpportunities(items, emptyListFilter()))).toEqual([
    'apartment',
    'house',
    'land',
  ]);
});

test('filters the list by column, kind, cities, and the lots waiting for my vote', async () => {
  const items = await listedLots();
  const filtered = (filter: Partial<ListFilter>): string[] =>
    identifiers(filterOpportunities(items, { ...emptyListFilter(), ...filter }));
  expect(filtered({ columns: [FunnelColumn.IN_ANALYSIS] })).toEqual(['land']);
  expect(filtered({ kinds: [PropertyKind.HOUSE] })).toEqual(['house']);
  expect(filtered({ kinds: [PropertyKind.HOUSE, PropertyKind.LAND] })).toEqual(['house', 'land']);
  expect(filtered({ cities: [nearbyCity.toLowerCase()] })).toEqual(['house']);
  expect(filtered({ cities: [sampleCity.toUpperCase()] })).toEqual(['apartment']);
  expect(filtered({ cities: [nearbyCity, sampleCity] })).toEqual(['apartment', 'house']);
  expect(filtered({ cities: [sampleCity.slice(0, -1)] })).toEqual([]);
  expect(filtered({ isAwaitingMyVote: true })).toEqual(['house', 'land']);
  expect(filtered({ cities: [nearbyCity], kinds: [PropertyKind.LAND] })).toEqual([]);
  expect(isFiltering({ ...emptyListFilter(), cities: [nearbyCity] })).toBe(true);
  expect(isFiltering({ ...emptyListFilter(), isAwaitingMyVote: true })).toBe(true);
});

test('filters by verdict, sale type, neighborhoods, price, area, discount, rooms, and auction', async () => {
  const items = await listedLots();
  const [apartment, house, land] = items;
  if (apartment == null || house == null || land == null) {
    return;
  }
  const lots = [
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
  const filtered = (filter: Partial<ListFilter>): string[] =>
    identifiers(filterOpportunities(lots, { ...emptyListFilter(), ...filter }));
  expect(filtered({ verdicts: [Verdict.WORTHWHILE, Verdict.LOSS] })).toEqual([
    'apartment',
    'house',
  ]);
  expect(filtered({ saleTypes: [SaleType.JUDICIAL] })).toEqual(['house']);
  expect(filtered({ neighborhoods: [sampleNeighborhood.toLowerCase()] })).toEqual(['apartment']);
  expect(filtered({ neighborhoods: ['centro', sampleNeighborhood] })).toEqual([
    'apartment',
    'house',
  ]);
  expect(filtered({ searchText: sampleNeighborhood.slice(0, -1) })).toEqual(['apartment']);
  expect(filtered({ searchText: 'HOUS' })).toEqual(['house']);
  expect(filtered({ searchText: '12.345' })).toEqual(['land']);
  expect(filtered({ searchText: 'inexistente' })).toEqual([]);
  expect(filtered({ minimumPriceInCents: HIGH_PRICE })).toEqual(['land']);
  expect(filtered({ maximumPriceInCents: LOW_PRICE })).toEqual(['apartment', 'house']);
  expect(filtered({ minimumAreaInSquareDecimeters: LAND_AREA_IN_SQUARE_DECIMETERS })).toEqual([
    'land',
  ]);
  expect(filtered({ maximumAreaInSquareDecimeters: SMALL_AREA_IN_SQUARE_DECIMETERS })).toEqual([]);
  expect(filtered({ minimumDiscountInBasisPoints: MIDDLE_DISCOUNT })).toEqual([
    'apartment',
    'land',
  ]);
  expect(filtered({ minimumBedroomCount: 3 })).toEqual(['house']);
  expect(filtered({ isUnknownKept: true, minimumBedroomCount: 3 })).toEqual(['house', 'land']);
  expect(filtered({ minimumBathroomCount: 2 })).toEqual(['apartment']);
  expect(filtered({ auctionDayCount: LATER_DAY_COUNT })).toEqual(['house']);
  expect(filtered({ auctionDayCount: 1 })).toEqual([]);
  expect(isFiltering({ ...emptyListFilter(), minimumBedroomCount: 2 })).toBe(true);
  expect(isFiltering({ ...emptyListFilter(), isUnknownKept: true })).toBe(false);
  expect(isFiltering({ ...emptyListFilter(), searchText: 'jasm' })).toBe(true);
});

test('keeps only lots on the chosen floor or with an elevator when asked', async () => {
  const items = await listedLots();
  const [apartment, house] = items;
  if (apartment == null || house == null) {
    return;
  }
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
  const filtered = (filter: Partial<ListFilter>): string[] =>
    identifiers(filterOpportunities(lots, { ...emptyListFilter(), ...filter }));
  expect(filtered({ floorNumber: 0 })).toEqual(['ground']);
  expect(filtered({ floorNumber: 7 })).toEqual(['high']);
  expect(filtered({ floorNumber: 7, isUnknownKept: true })).toEqual(['high', 'unknown']);
  expect(filtered({ hasElevator: true })).toEqual(['high']);
  expect(filtered({ hasElevator: true, isUnknownKept: true })).toEqual([
    'high',
    'unknown',
    'house',
  ]);
  expect(filtered({ floorNumber: 0, hasElevator: true })).toEqual([]);
});

function withLot(item: OpportunityListItem, lot: Partial<Lot>): OpportunityListItem {
  return {
    ...item,
    opportunity: { ...item.opportunity, lot: { ...item.opportunity.lot, ...lot } },
  };
}

test('splits a long list into pages of fifty and keeps the page inside the list', () => {
  const items = Array.from({ length: LONG_LIST_COUNT }, (_, index) => index);
  const first = pageOf(items, 1);
  const last = pageOf(items, LAST_PAGE_NUMBER);
  expect({ count: first.items.length, pageCount: first.pageCount }).toEqual({
    count: LOTS_PER_PAGE,
    pageCount: LAST_PAGE_NUMBER,
  });
  expect(last.items).toEqual(items.slice(LOTS_PER_PAGE * (LAST_PAGE_NUMBER - 1)));
  expect(pageOf(items, 0).pageNumber).toBe(1);
  expect(pageOf(items, LAST_PAGE_NUMBER + 1).pageNumber).toBe(LAST_PAGE_NUMBER);
  expect(pageOf([], 1)).toEqual({ items: [], pageCount: 1, pageNumber: 1 });
});

test('lists worthwhile lots first and losses last, then the nearest auction first', async () => {
  const items = await listedLots();
  const [apartment, house, land] = items;
  if (apartment == null || house == null || land == null) {
    return;
  }
  expect(
    identifiers(
      sortedLots(
        [
          judged(apartment, Verdict.LOSS),
          judged(house, Verdict.INCOMPLETE),
          judged(land, Verdict.WORTHWHILE),
        ],
        LotOrder.VERDICT,
      ),
    ),
  ).toEqual(['land', 'house', 'apartment']);
  const tied = [apartment, house, land].map((item) => judged(item, Verdict.INCOMPLETE));
  expect(identifiers(sortedLots(tied, LotOrder.VERDICT))).toEqual(identifiers(items));
  const [tiedApartment, tiedHouse, tiedLand] = tied;
  if (tiedApartment == null || tiedHouse == null || tiedLand == null) {
    return;
  }
  expect(
    identifiers(
      sortedLots(
        [tiedHouse, dated(tiedLand, LATER_DAY_COUNT), dated(tiedApartment, 1)],
        LotOrder.VERDICT,
      ),
    ),
  ).toEqual(['apartment', 'land', 'house']);
});

test('sorts by the auction, the return, the discount, the price, or the newest', async () => {
  const items = await listedLots();
  const [apartment, house, land] = items;
  if (apartment == null || house == null || land == null) {
    return;
  }
  const auctions = [
    judged(house, Verdict.WORTHWHILE),
    dated(land, LATER_DAY_COUNT),
    dated(apartment, 1),
  ];
  expect(identifiers(sortedLots(auctions, LotOrder.AUCTION))).toEqual([
    'apartment',
    'land',
    'house',
  ]);
  const returns = [
    returning(apartment, null),
    returning(house, LOW_RETURN),
    returning(land, HIGH_RETURN),
  ];
  expect(identifiers(sortedLots(returns, LotOrder.RETURN))).toEqual(['land', 'house', 'apartment']);
  const discounts = [
    discounted(apartment, LOW_DISCOUNT),
    discounted(house, null),
    discounted(land, HIGH_DISCOUNT),
  ];
  expect(identifiers(sortedLots(discounts, LotOrder.DISCOUNT))).toEqual([
    'land',
    'apartment',
    'house',
  ]);
  const prices = [priced(apartment, HIGH_PRICE), priced(house, LOW_PRICE), priced(land, null)];
  expect(identifiers(sortedLots(prices, LotOrder.PRICE))).toEqual(['house', 'apartment', 'land']);
  const created = [
    {
      ...apartment,
      opportunity: { ...apartment.opportunity, createdAt: '2026-12-01T10:00:00.000Z' },
    },
    { ...house, opportunity: { ...house.opportunity, createdAt: '2026-12-03T10:00:00.000Z' } },
    { ...land, opportunity: { ...land.opportunity, createdAt: '2026-12-02T10:00:00.000Z' } },
  ];
  expect(identifiers(sortedLots(created, LotOrder.NEWEST))).toEqual(['house', 'land', 'apartment']);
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
  const filter = {
    ...emptyListFilter(),
    cities: [sampleCity.toUpperCase(), sampleCity, nearbyCity],
    neighborhoods: ['CENTRO'],
  };
  expect(withKnownSpellings(filter, places)).toMatchObject({
    cities: [sampleCity, nearbyCity],
    neighborhoods: ['Centro'],
  });
});
