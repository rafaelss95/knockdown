import type { InferOutput } from 'valibot';
import { array, nullable, number, object, pipe, readonly, string } from 'valibot';
import type { Lot, PropertyKind } from '#source/domain/lot';
import { normalizedPlaceName } from '#source/domain/lot';
import { ratioInBasisPoints, roundedQuotient } from '#source/domain/money';

const SQUARE_DECIMETERS_PER_SQUARE_METER = 100n;
const MIDDLE_DIVISOR = 2;
const MEDIAN_PAIR_DIVISOR = 2n;
const MINIMUM_LOT_COUNT = 3;
const WELL_ABOVE_IN_BASIS_POINTS = 2500;

export function neighborhoodBenchmarks(lots: readonly PricedLot[]): NeighborhoodBenchmarks {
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

export function appraisalPerSquareMeterInCents(lot: PricedLot): number | null {
  const squareDecimeters = lot.privateAreaInSquareDecimeters ?? lot.totalAreaInSquareDecimeters;
  if (lot.appraisalValueInCents == null || squareDecimeters == null || squareDecimeters <= 0) {
    return null;
  }
  return roundedQuotient(
    BigInt(lot.appraisalValueInCents) * SQUARE_DECIMETERS_PER_SQUARE_METER,
    BigInt(squareDecimeters),
  );
}

export function neighborhoodNames(
  places: readonly NeighborhoodPlace[],
  state: string,
  city: string,
): readonly string[] {
  const cityName = normalizedPlaceName(city);
  const stateCode = state.toUpperCase();
  const spellingsByName = new Map<string, Map<string, number>>();
  for (const place of places) {
    const name = normalizedPlaceName(place.neighborhood);
    const isElsewhere =
      place.state.toUpperCase() !== stateCode || normalizedPlaceName(place.city ?? '') !== cityName;
    if (isElsewhere || name.length === 0) {
      continue;
    }
    const spellings = spellingsByName.get(name) ?? new Map<string, number>();
    countSpelling(spellings, spacedName(place.neighborhood));
    spellingsByName.set(name, spellings);
  }
  const names: string[] = [];
  for (const spellings of spellingsByName.values()) {
    names.push(preferredSpelling(spellings));
  }
  return names.toSorted(byPlaceName);
}

export function knownPlaces(places: readonly NeighborhoodPlace[]): readonly KnownPlace[] {
  const citiesByKey = new Map<string, CitySpellings>();
  for (const place of places) {
    const city = spacedName(place.city ?? '');
    const cityName = normalizedPlaceName(city);
    if (cityName.length === 0) {
      continue;
    }
    const state = place.state.toUpperCase();
    const key = `${state}|${cityName}`;
    const found = citiesByKey.get(key) ?? {
      cities: new Map<string, number>(),
      neighborhoods: new Map<string, Map<string, number>>(),
      state,
    };
    countSpelling(found.cities, city);
    const neighborhood = spacedName(place.neighborhood);
    const neighborhoodName = normalizedPlaceName(neighborhood);
    if (neighborhoodName.length > 0) {
      const spellings = found.neighborhoods.get(neighborhoodName) ?? new Map<string, number>();
      countSpelling(spellings, neighborhood);
      found.neighborhoods.set(neighborhoodName, spellings);
    }
    citiesByKey.set(key, found);
  }
  const known: KnownPlace[] = [];
  for (const found of citiesByKey.values()) {
    const neighborhoods: string[] = [];
    for (const spellings of found.neighborhoods.values()) {
      neighborhoods.push(preferredSpelling(spellings));
    }
    known.push({
      city: preferredSpelling(found.cities),
      neighborhoods: neighborhoods.toSorted(byPlaceName),
      state: found.state,
    });
  }
  return known.toSorted(
    (one, other) => one.state.localeCompare(other.state) || byPlaceName(one.city, other.city),
  );
}

function byPlaceName(one: string, other: string): number {
  return one.localeCompare(other, 'pt-BR');
}

function spacedName(text: string): string {
  return text.trim().replaceAll(/\s+/gu, ' ');
}

function countSpelling(spellings: Map<string, number>, spelling: string): void {
  spellings.set(spelling, (spellings.get(spelling) ?? 0) + 1);
}

function preferredSpelling(spellings: ReadonlyMap<string, number>): string {
  let chosen = '';
  let chosenCount = 0;
  for (const [spelling, count] of spellings) {
    if (chosen.length === 0 || spellingOrder([spelling, count], [chosen, chosenCount]) < 0) {
      chosen = spelling;
      chosenCount = count;
    }
  }
  return chosen;
}

function spellingOrder(one: CountedSpelling, other: CountedSpelling): number {
  const [oneSpelling, oneCount] = one;
  const [otherSpelling, otherCount] = other;
  if (oneCount !== otherCount) {
    return otherCount - oneCount;
  }
  const caseOrder = Number(isShouted(oneSpelling)) - Number(isShouted(otherSpelling));
  if (caseOrder !== 0) {
    return caseOrder;
  }
  const accentOrder = accentCount(otherSpelling) - accentCount(oneSpelling);
  if (accentOrder !== 0) {
    return accentOrder;
  }
  return oneSpelling.localeCompare(otherSpelling, 'pt-BR');
}

function isShouted(spelling: string): boolean {
  return spelling === spelling.toUpperCase() && spelling !== spelling.toLowerCase();
}

function accentCount(spelling: string): number {
  return spelling.normalize('NFD').length - spelling.length;
}

function neighborhoodKey(lot: PricedLot): string | null {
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

export const knownPlaceSchema = object({
  city: string(),
  neighborhoods: pipe(array(string()), readonly()),
  state: string(),
});
export const neighborhoodComparisonSchema = object({
  differenceInBasisPoints: nullable(number()),
  lotCount: number(),
  lotPerSquareMeterInCents: number(),
  medianPerSquareMeterInCents: number(),
});

type CitySpellings = {
  cities: Map<string, number>;
  neighborhoods: Map<string, Map<string, number>>;
  state: string;
};

type CountedSpelling = readonly [string, number];

type NeighborhoodBenchmark = { lotCount: number; medianInCents: number };

export type NeighborhoodBenchmarks = ReadonlyMap<string, NeighborhoodBenchmark>;

export type NeighborhoodPlace = { city: string | null; neighborhood: string; state: string };

export type KnownPlace = InferOutput<typeof knownPlaceSchema>;

export type NeighborhoodComparison = InferOutput<typeof neighborhoodComparisonSchema>;

export type PricedLot = {
  appraisalValueInCents: number | null;
  city: string | null;
  kind: PropertyKind;
  neighborhood: string;
  privateAreaInSquareDecimeters: number | null;
  state: string;
  totalAreaInSquareDecimeters: number | null;
};
