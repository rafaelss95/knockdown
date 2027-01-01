import { expect, test } from 'vitest';
import type { ListFilter } from '#source/contract/shared';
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
import {
  OTHER_CITY,
  OTHER_NEIGHBORHOOD,
  SAMPLE_CITY,
  SAMPLE_NEIGHBORHOOD,
} from '#tests/support/fake';

const LARGE_DIGIT_COUNT = 400;
const THIRD_PAGE_NUMBER = 3;
const FOURTH_FLOOR_NUMBER = 4;
const MAXIMUM_FLOOR_NUMBER = 99;
const WHOLE_IN_BASIS_POINTS = 10_000;

test('writes every filter and the page into the query and reads them back', () => {
  const filter = {
    ...emptyListFilter(),
    auctionDayCount: 7,
    cities: [SAMPLE_CITY, OTHER_CITY],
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
    neighborhoods: [SAMPLE_NEIGHBORHOOD],
    order: LotOrder.AUCTION,
    saleTypes: [SaleType.JUDICIAL],
    searchText: '0231',
    state: 'TO',
    statuses: [LotStatus.ACTIVE, LotStatus.ARCHIVED],
    verdicts: [Verdict.WORTHWHILE],
  };
  const query = listQuery(filter, THIRD_PAGE_NUMBER);
  const neighborhoodQuery = encoded(SAMPLE_NEIGHBORHOOD);
  expect(String(query)).toBe(
    `verdict=worthwhile&column=in-analysis&column=diligence&kind=house&saleType=judicial&status=active&status=archived&state=TO&city=${encoded(SAMPLE_CITY)}&city=${encoded(OTHER_CITY)}&neighborhood=${neighborhoodQuery}&search=0231&minimumPrice=100000&maximumPrice=250000&minimumArea=40&maximumArea=120&minimumDiscount=30&bedrooms=3&bathrooms=2&parking=1&floor=0&auctionDays=7&elevator=true&keepUnknown=true&awaitingMyVote=true&order=auction&page=3`,
  );
  expect(listFilterFrom(query)).toStrictEqual(filter);
  expect(pageNumberFrom(query)).toBe(THIRD_PAGE_NUMBER);
});

test('lists every status unless the query names some, and the app asks for active lots', () => {
  expect(filterOf('').statuses).toStrictEqual([]);
  expect(defaultQueryText('kind=house')).toBe('kind=house&status=active');
  expect(defaultQueryText('status=archived')).toBe('status=archived');
  expect(filterOf('standing=archived').statuses).toStrictEqual([LotStatus.ARCHIVED]);
  expect(filterOf('status=gone').statuses).toStrictEqual([]);
  expect(filterOf('status=active&status=archived').statuses).toStrictEqual([
    LotStatus.ACTIVE,
    LotStatus.ARCHIVED,
  ]);
  const archived = filterOf('status=archived&status=archived');
  expect(archived.statuses).toStrictEqual([LotStatus.ARCHIVED]);
  expect(queryText(archived)).toBe('status=archived');
  expect(queryText(emptyListFilter())).toBe('');
});

test('trims the search text and leaves a blank one out of the query', () => {
  const neighborhoodQuery = encoded(SAMPLE_NEIGHBORHOOD);
  expect(filterOf(`search=%20${neighborhoodQuery}%20`).searchText).toBe(SAMPLE_NEIGHBORHOOD);
  expect(queryText({ ...emptyListFilter(), searchText: ' 0231 ' })).toBe('search=0231');
  expect(queryText({ ...emptyListFilter(), searchText: '   ' })).toBe('');
});

test('ignores a state that does not exist and a page that is not a whole number', () => {
  expect(filterOf('state=ZZ').state).toBe('');
  expect(filterOf('state=to').state).toBe('TO');
  expect(pageNumberFrom(new URLSearchParams('page=2.5'))).toBe(1);
  expect(pageNumberFrom(new URLSearchParams('page=0'))).toBe(1);
  expect(pageNumberFrom(new URLSearchParams('page=-2'))).toBe(1);
});

test('ignores a floor outside zero to ninety-nine', () => {
  expect(filterOf('floor=100').floorNumber).toBeNull();
  expect(filterOf('floor=99').floorNumber).toBe(MAXIMUM_FLOOR_NUMBER);
});

test('ignores a minimum discount above 100 percent', () => {
  expect(filterOf('minimumDiscount=101').minimumDiscountInBasisPoints).toBeNull();
  expect(filterOf('minimumDiscount=100').minimumDiscountInBasisPoints).toBe(WHOLE_IN_BASIS_POINTS);
});

test('reads the old ground floor check as floor zero', () => {
  expect(filterOf('groundFloor=true').floorNumber).toBe(0);
  expect(filterOf('floor=4&groundFloor=true').floorNumber).toBe(FOURTH_FLOOR_NUMBER);
});

test('reads the old district parameter as the neighborhood', () => {
  expect(filterOf('district=Centro').neighborhoods).toStrictEqual(['Centro']);
  expect(
    filterOf(`neighborhood=${OTHER_NEIGHBORHOOD}&district=Centro`).neighborhoods,
  ).toStrictEqual([OTHER_NEIGHBORHOOD]);
  expect(queryText({ ...emptyListFilter(), neighborhoods: ['Centro'] })).toBe(
    'neighborhood=Centro',
  );
});

test('reads each place once, without blanks or extra spaces', () => {
  const query = new URLSearchParams(
    `city=${encoded(SAMPLE_CITY)}&city=++&city=${encoded(` ${SAMPLE_CITY.toUpperCase()} `)}&neighborhood=Vila++Nova`,
  );
  expect(listFilterFrom(query)).toMatchObject({
    cities: [SAMPLE_CITY],
    neighborhoods: ['Vila Nova'],
  });
});

test('leaves the empty filter and the first page out of the query', () => {
  expect(queryText(emptyListFilter())).toBe('');
  const unknown = new URLSearchParams(
    'column=nowhere&kind=castle&order=random&page=none&bedrooms=many&minimumPrice=-5',
  );
  expect(listFilterFrom(unknown)).toStrictEqual({ ...emptyListFilter(), statuses: [] });
  expect(pageNumberFrom(unknown)).toBe(1);
});

test('leaves out a number that is too large to hold', () => {
  const digits = '9'.repeat(LARGE_DIGIT_COUNT);
  const query = new URLSearchParams({ minimumPrice: digits, page: digits });
  expect(listFilterFrom(query).minimumPriceInCents).toBeNull();
  expect(pageNumberFrom(query)).toBe(1);
});

function encoded(text: string): string {
  return String(new URLSearchParams({ text })).slice('text='.length);
}

test('keeps the texts and lists of the address within their limits', () => {
  const lineLength = textLimits[TextKind.LINE].maximumLength;
  const query = new URLSearchParams({ search: 'a'.repeat(lineLength + 1), state: 'TOO' });
  for (let index = 0; index <= MAXIMUM_LIST_LENGTH; index += 1) {
    query.append('city', `${SAMPLE_CITY} ${String(index)}`);
  }
  const filter = listFilterFrom(query);
  expect(filter.searchText).toHaveLength(lineLength);
  expect(filter.state).toBe('');
  expect(filter.cities).toHaveLength(MAXIMUM_LIST_LENGTH);
});

function defaultQueryText(query: string): string {
  return String(withActiveDefault(new URLSearchParams(query)));
}

function filterOf(query: string): ListFilter {
  return listFilterFrom(new URLSearchParams(query));
}

function queryText(filter: ListFilter): string {
  return String(listQuery(filter, 1));
}
