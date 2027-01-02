export const WHOLE_IN_BASIS_POINTS = 10_000;
const PAIR_COUNT = 2;
const ROUNDING_FACTOR = 2n;
const ZERO_CENTS = 0n;
const ONE_CENT = 1n;

export function isShareInBasisPoints(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0 && value <= WHOLE_IN_BASIS_POINTS;
}

export function isWholeOrNull(value: number | null): boolean {
  return value == null || (Number.isSafeInteger(value) && value >= 0);
}

export function percentageOfAmount(amountInCents: number, rateInBasisPoints: number): number {
  return roundedProductQuotient(amountInCents, rateInBasisPoints, WHOLE_IN_BASIS_POINTS);
}

export function ratioInBasisPoints(numerator: number, denominator: number): number | null {
  if (denominator <= 0) {
    return null;
  }
  return roundedProductQuotient(numerator, WHOLE_IN_BASIS_POINTS, denominator);
}

function roundedProductQuotient(one: number, other: number, denominator: number): number {
  const product = one * other;
  if (!Number.isSafeInteger(product) || !Number.isSafeInteger(denominator)) {
    return roundedQuotient(BigInt(one) * BigInt(other), BigInt(denominator));
  }
  const magnitude = Math.abs(product);
  const quotient = Math.floor(magnitude / denominator);
  const remainder = magnitude - quotient * denominator;
  const rounded = remainder >= denominator - remainder ? quotient + 1 : quotient;
  return product < 0 ? 0 - rounded : rounded;
}

export function roundedQuotient(numerator: bigint, denominator: bigint): number {
  const magnitude = numerator < ZERO_CENTS ? -numerator : numerator;
  const rounded = (magnitude * ROUNDING_FACTOR + denominator) / (denominator * ROUNDING_FACTOR);
  return Number(numerator < ZERO_CENTS ? -rounded : rounded);
}

export function flooredQuotient(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator;
  if (numerator % denominator < ZERO_CENTS) {
    return quotient - ONE_CENT;
  }
  return quotient;
}

export function medianInCents(amounts: ReadonlyArray<number>): number {
  const sorted = amounts.toSorted((one, other) => one - other);
  const middle = Math.floor(sorted.length / PAIR_COUNT);
  const upper = sorted[middle] ?? 0;
  if (sorted.length % PAIR_COUNT === 1) {
    return upper;
  }
  const lower = sorted[middle - 1] ?? upper;
  return Math.round((lower + upper) / PAIR_COUNT);
}

export function splitByWeights(amountInCents: number, weights: ReadonlyArray<number>): number[] {
  const total = wholeTotal(weights.map(BigInt));
  if (weights.length === 0 || total <= ZERO_CENTS || weights.some((weight) => weight < 0)) {
    throw new RangeError('Weights must be non-negative and add up to more than zero.');
  }
  const amount = BigInt(amountInCents);
  const parts: ReadonlyArray<SplitPart> = weights.map((weight, index) => {
    const product = amount * BigInt(weight);
    const floor = flooredQuotient(product, total);
    return { floor, index, remainder: product - floor * total };
  });
  const assigned = wholeTotal(parts.map((part) => part.floor));
  const leftoverCount = Number(amount - assigned);
  const receivers = new Set(
    parts
      .toSorted((one, other) => compareRemainders(one, other))
      .slice(0, leftoverCount)
      .map((part) => part.index),
  );
  return parts.map((part) => Number(part.floor) + (receivers.has(part.index) ? 1 : 0));
}

function wholeTotal(values: ReadonlyArray<bigint>): bigint {
  let total = ZERO_CENTS;
  for (const value of values) {
    total += value;
  }
  return total;
}

function compareRemainders(one: SplitPart, other: SplitPart): number {
  if (one.remainder === other.remainder) {
    return one.index - other.index;
  }
  return one.remainder > other.remainder ? -1 : 1;
}

type SplitPart = { floor: bigint; index: number; remainder: bigint };
