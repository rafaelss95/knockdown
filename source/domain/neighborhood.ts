import type { Lot } from '#source/domain/lot.ts';
import { normalizedPlaceName } from '#source/domain/lot.ts';
import { ratioInBasisPoints, roundedQuotient } from '#source/domain/money.ts';

const SQUARE_DECIMETERS_PER_SQUARE_METER = 100n;
const MIDDLE_DIVISOR = 2;
const MEDIAN_PAIR_DIVISOR = 2n;
const MINIMUM_LOT_COUNT = 3;
const WELL_ABOVE_IN_BASIS_POINTS = 2500;

export function neighborhoodBenchmarks(lots: readonly Lot[]): NeighborhoodBenchmarks {
  const pricesByNeighborhood = new Map<string, number[]>();
  for (const lot of lots) {
    const key = neighborhoodKey(lot);
    const price = appraisalPerSquareMeterInCents(lot);
    if (key == null || price == null) {
      continue;
    }
    const prices = pricesByNeighborhood.get(key) ?? [];
    prices.push(price);
    pricesByNeighborhood.set(key, prices);
  }
  const benchmarks = new Map<string, NeighborhoodBenchmark>();
  for (const [key, prices] of pricesByNeighborhood) {
    benchmarks.set(key, { lotCount: prices.length, medianInCents: median(prices) });
  }
  return benchmarks;
}

export function compareWithNeighborhood(
  lot: Lot,
  benchmarks: NeighborhoodBenchmarks,
): NeighborhoodComparison | null {
  const key = neighborhoodKey(lot);
  const lotPriceInCents = appraisalPerSquareMeterInCents(lot);
  if (key == null || lotPriceInCents == null) {
    return null;
  }
  const benchmark = benchmarks.get(key) ?? null;
  if (benchmark == null || benchmark.lotCount < MINIMUM_LOT_COUNT) {
    return null;
  }
  return {
    differenceInBasisPoints: ratioInBasisPoints(
      lotPriceInCents - benchmark.medianInCents,
      benchmark.medianInCents,
    ),
    lotCount: benchmark.lotCount,
    lotPerSquareMeterInCents: lotPriceInCents,
    medianPerSquareMeterInCents: benchmark.medianInCents,
  };
}

export function isWellAboveNeighborhood(comparison: NeighborhoodComparison): boolean {
  return (comparison.differenceInBasisPoints ?? 0) >= WELL_ABOVE_IN_BASIS_POINTS;
}

export function appraisalPerSquareMeterInCents(lot: Lot): number | null {
  const squareDecimeters = lot.privateAreaInSquareDecimeters ?? lot.totalAreaInSquareDecimeters;
  if (lot.appraisalValueInCents == null || squareDecimeters == null || squareDecimeters <= 0) {
    return null;
  }
  return roundedQuotient(
    BigInt(lot.appraisalValueInCents) * SQUARE_DECIMETERS_PER_SQUARE_METER,
    BigInt(squareDecimeters),
  );
}

function neighborhoodKey(lot: Lot): string | null {
  const city = normalizedPlaceName(lot.city ?? '');
  const neighborhood = normalizedPlaceName(lot.neighborhood);
  if (city.length === 0 || neighborhood.length === 0) {
    return null;
  }
  return [lot.state, city, neighborhood, lot.kind].join('|');
}

function median(prices: readonly number[]): number {
  const sorted = prices.toSorted((one, other) => one - other);
  const middle = Math.floor(sorted.length / MIDDLE_DIVISOR);
  const upper = sorted[middle] ?? 0;
  if (sorted.length % MIDDLE_DIVISOR === 1) {
    return upper;
  }
  const lower = sorted[middle - 1] ?? upper;
  return roundedQuotient(BigInt(lower + upper), MEDIAN_PAIR_DIVISOR);
}

type NeighborhoodBenchmark = {
  lotCount: number;
  medianInCents: number;
};

export type NeighborhoodBenchmarks = ReadonlyMap<string, NeighborhoodBenchmark>;

export type NeighborhoodComparison = {
  differenceInBasisPoints: number | null;
  lotCount: number;
  lotPerSquareMeterInCents: number;
  medianPerSquareMeterInCents: number;
};
