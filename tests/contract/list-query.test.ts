import { expect, test } from 'vitest';
import {
  emptyListFilter,
  listFilterFrom,
  listQuery,
  LotOrder,
  LotStatus,
  pageNumberFrom,
  withActiveDefault,
} from '#source/contract/list-query';
import { SaleType } from '#source/domain/diligence';
import { MAXIMUM_LIST_LENGTH, TextKind, textLimits } from '#source/domain/field-limits';
import { FunnelColumn } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { Verdict } from '#source/domain/verdict';
import { otherCity, otherNeighborhood, sampleCity, sampleNeighborhood } from '#tests/support/fake';

const THIRD_PAGE_NUMBER = 3;
const FOURTH_FLOOR_NUMBER = 4;
const MAXIMUM_FLOOR_NUMBER = 99;
const WHOLE_IN_BASIS_POINTS = 10_000;

test('writes every filter and the page into the query and reads them back', () => {
  const filter = {
    ...emptyListFilter(),
    auctionDayCount: 7,
    cities: [sampleCity, otherCity],
    columns: [FunnelColumn.IN_ANALYSIS, FunnelColumn.DILIGENCE],
    floorNumber: 0,
    hasElevator: true,
    isAwaitingMyVote: true,
    isUnknownKept: true,
    kinds: [PropertyKind.HOUSE],
    maximumAreaInSquareDecimeters: 12_000,
    maximumPriceInCents: 25_000_000,
    minimumAreaInSquareDecimeters: 4000,
    minimumBathroomCount: 2,
    minimumBedroomCount: 3,
    minimumDiscountInBasisPoints: 3000,
    minimumParkingSpaceCount: 1,
    minimumPriceInCents: 10_000_000,
    neighborhoods: [sampleNeighborhood],
    order: LotOrder.AUCTION,
    saleTypes: [SaleType.JUDICIAL],
    searchText: '0231',
    state: 'TO',
    statuses: [LotStatus.ACTIVE, LotStatus.ARCHIVED],
    verdicts: [Verdict.WORTHWHILE],
  };
  const query = listQuery(filter, THIRD_PAGE_NUMBER);
  const neighborhoodQuery = encoded(sampleNeighborhood);
  expect(query.toString()).toBe(
    `verdict=worthwhile&column=in-analysis&column=diligence&kind=house&saleType=judicial&status=active&status=archived&state=TO&city=${encoded(sampleCity)}&city=${encoded(otherCity)}&neighborhood=${neighborhoodQuery}&search=0231&minimumPrice=100000&maximumPrice=250000&minimumArea=40&maximumArea=120&minimumDiscount=30&bedrooms=3&bathrooms=2&parking=1&floor=0&auctionDays=7&elevator=true&keepUnknown=true&awaitingMyVote=true&order=auction&page=3`,
  );
  expect(listFilterFrom(query)).toStrictEqual(filter);
  expect(pageNumberFrom(query)).toBe(THIRD_PAGE_NUMBER);
});

test('lists every status unless the query names some, and the app asks for active lots', () => {
  expect(listFilterFrom(new URLSearchParams('')).statuses).toStrictEqual([]);
  expect(withActiveDefault(new URLSearchParams('kind=house')).toString()).toBe(
    'kind=house&status=active',
  );
  expect(withActiveDefault(new URLSearchParams('status=archived')).toString()).toBe(
    'status=archived',
  );
  expect(listFilterFrom(new URLSearchParams('standing=archived')).statuses).toStrictEqual([
    LotStatus.ARCHIVED,
  ]);
  expect(listFilterFrom(new URLSearchParams('status=gone')).statuses).toStrictEqual([]);
  expect(
    listFilterFrom(new URLSearchParams('status=active&status=archived')).statuses,
  ).toStrictEqual([LotStatus.ACTIVE, LotStatus.ARCHIVED]);
  const archived = listFilterFrom(new URLSearchParams('status=archived&status=archived'));
  expect(archived.statuses).toStrictEqual([LotStatus.ARCHIVED]);
  expect(listQuery(archived, 1).toString()).toBe('status=archived');
  expect(listQuery(emptyListFilter(), 1).toString()).toBe('');
});

test('trims the search text and leaves a blank one out of the query', () => {
  const neighborhoodQuery = encoded(sampleNeighborhood);
  expect(listFilterFrom(new URLSearchParams(`search=%20${neighborhoodQuery}%20`)).searchText).toBe(
    sampleNeighborhood,
  );
  expect(listQuery({ ...emptyListFilter(), searchText: ' 0231 ' }, 1).toString()).toBe(
    'search=0231',
  );
  expect(listQuery({ ...emptyListFilter(), searchText: '   ' }, 1).toString()).toBe('');
});

test('ignores a floor outside zero to ninety-nine', () => {
  expect(listFilterFrom(new URLSearchParams('floor=100')).floorNumber).toBeNull();
  expect(listFilterFrom(new URLSearchParams('floor=99')).floorNumber).toBe(MAXIMUM_FLOOR_NUMBER);
});

test('ignores a minimum discount above 100 percent', () => {
  expect(
    listFilterFrom(new URLSearchParams('minimumDiscount=101')).minimumDiscountInBasisPoints,
  ).toBeNull();
  expect(
    listFilterFrom(new URLSearchParams('minimumDiscount=100')).minimumDiscountInBasisPoints,
  ).toBe(WHOLE_IN_BASIS_POINTS);
});

test('reads the old ground floor check as floor zero', () => {
  expect(listFilterFrom(new URLSearchParams('groundFloor=true')).floorNumber).toBe(0);
  expect(listFilterFrom(new URLSearchParams('floor=4&groundFloor=true')).floorNumber).toBe(
    FOURTH_FLOOR_NUMBER,
  );
});

test('reads the old district parameter as the neighborhood', () => {
  expect(listFilterFrom(new URLSearchParams('district=Centro')).neighborhoods).toStrictEqual([
    'Centro',
  ]);
  expect(
    listFilterFrom(new URLSearchParams(`neighborhood=${otherNeighborhood}&district=Centro`))
      .neighborhoods,
  ).toStrictEqual([otherNeighborhood]);
  expect(listQuery({ ...emptyListFilter(), neighborhoods: ['Centro'] }, 1).toString()).toBe(
    'neighborhood=Centro',
  );
});

test('reads each place once, without blanks or extra spaces', () => {
  const query = new URLSearchParams(
    `city=${encoded(sampleCity)}&city=++&city=${encoded(` ${sampleCity.toUpperCase()} `)}&neighborhood=Vila++Nova`,
  );
  expect(listFilterFrom(query)).toMatchObject({
    cities: [sampleCity],
    neighborhoods: ['Vila Nova'],
  });
});

test('leaves the empty filter and the first page out of the query', () => {
  expect(listQuery(emptyListFilter(), 1).toString()).toBe('');
  const unknown = new URLSearchParams(
    'column=nowhere&kind=castle&order=random&page=none&bedrooms=many&minimumPrice=-5',
  );
  expect(listFilterFrom(unknown)).toStrictEqual({ ...emptyListFilter(), statuses: [] });
  expect(pageNumberFrom(unknown)).toBe(1);
});

function encoded(text: string): string {
  return new URLSearchParams({ text }).toString().slice('text='.length);
}

test('keeps the texts and lists of the address within their limits', () => {
  const lineLength = textLimits[TextKind.LINE].maximumLength;
  const query = new URLSearchParams({ search: 'a'.repeat(lineLength + 1), state: 'TOO' });
  for (let index = 0; index <= MAXIMUM_LIST_LENGTH; index += 1) {
    query.append('city', `${sampleCity} ${String(index)}`);
  }
  const filter = listFilterFrom(query);
  expect(filter.searchText).toHaveLength(lineLength);
  expect(filter.state).toBe('TO');
  expect(filter.cities).toHaveLength(MAXIMUM_LIST_LENGTH);
});
