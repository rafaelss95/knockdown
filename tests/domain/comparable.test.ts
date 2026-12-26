import { expect, test } from 'vitest';
import type { Comparable } from '#source/domain/comparable';
import {
  comparableProblems,
  ComparableProblem,
  ComparableReach,
  comparableSummary,
  pricePerSquareMeter,
} from '#source/domain/comparable';

const HIGH_PRICE_IN_CENTS = 36_000_000;
const MIDDLE_PRICE_IN_CENTS = 30_000_000;
const LOW_PRICE_IN_CENTS = 24_000_000;
const SUGGESTED_PRICE_IN_CENTS = 22_500_000;
const MIDDLE_PER_SQUARE_METER_IN_CENTS = 500_000;
const AREA_IN_SQUARE_DECIMETERS = 6000;
const LOT_AREA_IN_SQUARE_DECIMETERS = 5000;

function listing(priceInCents: number, area = AREA_IN_SQUARE_DECIMETERS): Comparable {
  return {
    areaInSquareDecimeters: area,
    link: 'https://www.olx.com.br/anuncio/1',
    observedOn: '2026-12-09',
    priceInCents,
    reach: ComparableReach.BUILDING,
  };
}

test('checks the link, the price, the area, and the date of a listing', () => {
  expect(comparableProblems(listing(MIDDLE_PRICE_IN_CENTS))).toStrictEqual([]);
  expect(comparableProblems({ ...listing(0, 0), link: 'olx', observedOn: 'ontem' })).toStrictEqual([
    ComparableProblem.LINK,
    ComparableProblem.PRICE,
    ComparableProblem.AREA,
    ComparableProblem.DATE,
  ]);
});

test('takes the median price per square meter and discounts the negotiation', () => {
  expect(pricePerSquareMeter(listing(MIDDLE_PRICE_IN_CENTS))).toBe(
    MIDDLE_PER_SQUARE_METER_IN_CENTS,
  );
  expect(comparableSummary([], LOT_AREA_IN_SQUARE_DECIMETERS)).toBeNull();
  const odd = comparableSummary(
    [listing(HIGH_PRICE_IN_CENTS), listing(MIDDLE_PRICE_IN_CENTS), listing(LOW_PRICE_IN_CENTS)],
    LOT_AREA_IN_SQUARE_DECIMETERS,
  );
  expect(odd).toStrictEqual({
    count: 3,
    highestPerSquareMeterInCents: 600_000,
    isStrong: true,
    lowestPerSquareMeterInCents: 400_000,
    medianPerSquareMeterInCents: MIDDLE_PER_SQUARE_METER_IN_CENTS,
    negotiationDiscountInBasisPoints: 1000,
    suggestedSalePriceInCents: SUGGESTED_PRICE_IN_CENTS,
  });
  const even = comparableSummary(
    [listing(MIDDLE_PRICE_IN_CENTS), listing(LOW_PRICE_IN_CENTS)],
    null,
  );
  expect(even).toMatchObject({
    isStrong: false,
    medianPerSquareMeterInCents: 450_000,
    suggestedSalePriceInCents: null,
  });
});
