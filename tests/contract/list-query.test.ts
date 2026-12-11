import { expect, test } from 'vitest';
import {
  emptyListFilter,
  LotOrder,
  listFilterFrom,
  listQuery,
  pageNumberFrom,
} from '#source/contract/list-query';
import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';
import { PipelineColumn } from '#source/domain/pipeline';
import { Verdict } from '#source/domain/verdict';

const THIRD_PAGE_NUMBER = 3;
const FOURTH_FLOOR_NUMBER = 4;
const MAXIMUM_FLOOR_NUMBER = 99;
const WHOLE_IN_BASIS_POINTS = 10_000;

test('writes every filter and the page into the query and reads them back', () => {
  const filter = {
    ...emptyListFilter(),
    auctionDayCount: 7,
    city: 'Aracaju',
    columns: [PipelineColumn.IN_ANALYSIS, PipelineColumn.DILIGENCE],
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
    neighborhood: 'Jabotiana',
    order: LotOrder.AUCTION,
    saleTypes: [SaleType.JUDICIAL],
    searchText: '0231',
    state: 'SE',
    verdicts: [Verdict.WORTHWHILE],
  };
  const query = listQuery(filter, THIRD_PAGE_NUMBER);
  expect(query.toString()).toBe(
    'verdict=worthwhile&column=in-analysis&column=diligence&kind=house&saleType=judicial&state=SE&city=Aracaju&neighborhood=Jabotiana&search=0231&minimumPrice=100000&maximumPrice=250000&minimumArea=40&maximumArea=120&minimumDiscount=30&bedrooms=3&bathrooms=2&parking=1&floor=0&auctionDays=7&elevator=true&keepUnknown=true&awaitingMyVote=true&order=auction&page=3',
  );
  expect(listFilterFrom(query)).toEqual(filter);
  expect(pageNumberFrom(query)).toBe(THIRD_PAGE_NUMBER);
});

test('trims the search text and leaves a blank one out of the query', () => {
  expect(listFilterFrom(new URLSearchParams('search=%20Jabotiana%20')).searchText).toBe(
    'Jabotiana',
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
  expect(listFilterFrom(new URLSearchParams('district=Centro')).neighborhood).toBe('Centro');
  expect(
    listFilterFrom(new URLSearchParams('neighborhood=Atalaia&district=Centro')).neighborhood,
  ).toBe('Atalaia');
  expect(listQuery({ ...emptyListFilter(), neighborhood: 'Centro' }, 1).toString()).toBe(
    'neighborhood=Centro',
  );
});

test('leaves the empty filter and the first page out of the query', () => {
  expect(listQuery({ ...emptyListFilter(), city: '  ' }, 1).toString()).toBe('');
  const unknown = new URLSearchParams(
    'column=nowhere&kind=castle&order=random&page=none&bedrooms=many&minimumPrice=-5',
  );
  expect(listFilterFrom(unknown)).toEqual(emptyListFilter());
  expect(pageNumberFrom(unknown)).toBe(1);
});
