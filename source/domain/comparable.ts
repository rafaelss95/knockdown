import type { InferOutput } from 'valibot';
import { boolean, enum_, nullable, number, object, string } from 'valibot';
import { isCalendarDate } from '#source/domain/calendar';
import { percentageOfAmount, roundedQuotient, wholeInBasisPoints } from '#source/domain/money';

const SQUARE_DECIMETERS_PER_SQUARE_METER = 100n;
export const NEGOTIATION_DISCOUNT_IN_BASIS_POINTS = 1000;
export const STRONG_SAMPLE_COUNT = 3;
const HALVES = 2;
const linkPattern = /^https?:\/\/\S+$/u;

export enum ComparableReach {
  BUILDING = 'building',
  NEIGHBORHOOD = 'neighborhood',
  STREET = 'street',
}

export enum ComparableProblem {
  AREA = 'comparable-area',
  DATE = 'comparable-date',
  LINK = 'comparable-link',
  PRICE = 'comparable-price',
}

export function comparableProblems(comparable: Comparable): ComparableProblem[] {
  const problems: ComparableProblem[] = [];
  if (!linkPattern.test(comparable.link)) {
    problems.push(ComparableProblem.LINK);
  }
  if (!isPositiveAmount(comparable.priceInCents)) {
    problems.push(ComparableProblem.PRICE);
  }
  if (!isPositiveAmount(comparable.areaInSquareDecimeters)) {
    problems.push(ComparableProblem.AREA);
  }
  if (!isCalendarDate(comparable.observedOn)) {
    problems.push(ComparableProblem.DATE);
  }
  return problems;
}

export function pricePerSquareMeter(comparable: Comparable): number {
  return roundedQuotient(
    BigInt(comparable.priceInCents) * SQUARE_DECIMETERS_PER_SQUARE_METER,
    BigInt(comparable.areaInSquareDecimeters),
  );
}

export function comparableSummary(
  comparables: readonly Comparable[],
  lotAreaInSquareDecimeters: number | null,
): ComparableSummary | null {
  const prices = comparables.map((comparable) => pricePerSquareMeter(comparable));
  const sorted = prices.toSorted((one, other) => one - other);
  const lowest = sorted.at(0);
  const highest = sorted.at(-1);
  if (lowest == null || highest == null) {
    return null;
  }
  const median = medianOf(sorted);
  return {
    count: sorted.length,
    highestPerSquareMeterInCents: highest,
    isStrong: sorted.length >= STRONG_SAMPLE_COUNT,
    lowestPerSquareMeterInCents: lowest,
    medianPerSquareMeterInCents: median,
    negotiationDiscountInBasisPoints: NEGOTIATION_DISCOUNT_IN_BASIS_POINTS,
    suggestedSalePriceInCents:
      lotAreaInSquareDecimeters == null ? null : suggestedPrice(median, lotAreaInSquareDecimeters),
  };
}

function suggestedPrice(
  medianPerSquareMeterInCents: number,
  areaInSquareDecimeters: number,
): number {
  const askingInCents = roundedQuotient(
    BigInt(medianPerSquareMeterInCents) * BigInt(areaInSquareDecimeters),
    SQUARE_DECIMETERS_PER_SQUARE_METER,
  );
  return percentageOfAmount(
    askingInCents,
    wholeInBasisPoints() - NEGOTIATION_DISCOUNT_IN_BASIS_POINTS,
  );
}

function medianOf(sorted: readonly number[]): number {
  const middle = Math.floor(sorted.length / HALVES);
  const upper = sorted[middle] ?? 0;
  if (sorted.length % HALVES === 1) {
    return upper;
  }
  const lower = sorted[middle - 1] ?? upper;
  return Math.round((lower + upper) / HALVES);
}

function isPositiveAmount(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

export const comparableSchema = object({
  areaInSquareDecimeters: number(),
  link: string(),
  observedOn: string(),
  priceInCents: number(),
  reach: enum_(ComparableReach),
});
export const comparableSummarySchema = object({
  count: number(),
  highestPerSquareMeterInCents: number(),
  isStrong: boolean(),
  lowestPerSquareMeterInCents: number(),
  medianPerSquareMeterInCents: number(),
  negotiationDiscountInBasisPoints: number(),
  suggestedSalePriceInCents: nullable(number()),
});

export type Comparable = InferOutput<typeof comparableSchema>;

export type ComparableSummary = InferOutput<typeof comparableSummarySchema>;
