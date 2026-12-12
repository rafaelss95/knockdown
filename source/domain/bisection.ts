const HALVING_DIVISOR = 2;
const SLOW_STEP_LIMIT = 3;

export function largestSatisfying(
  lowest: number,
  highest: number,
  isSatisfied: (candidate: number) => boolean,
): number | null {
  if (!isSatisfied(lowest)) {
    return null;
  }
  if (isSatisfied(highest)) {
    return highest;
  }
  let satisfied = lowest;
  let unsatisfied = highest;
  while (unsatisfied - satisfied > 1) {
    const middle = satisfied + Math.floor((unsatisfied - satisfied) / HALVING_DIVISOR);
    if (isSatisfied(middle)) {
      satisfied = middle;
    } else {
      unsatisfied = middle;
    }
  }
  return satisfied;
}

export function largestAtLeast(
  lowest: number,
  highest: number,
  threshold: number,
  valueAt: (candidate: number) => number,
): number | null {
  const lowestValue = valueAt(lowest);
  if (lowestValue < threshold) {
    return null;
  }
  const highestValue = valueAt(highest);
  if (highestValue >= threshold) {
    return highest;
  }
  let satisfied: Probe = { candidate: lowest, distance: lowestValue - threshold };
  let unsatisfied: Probe = { candidate: highest, distance: threshold - highestValue };
  let slowStepCount = 0;
  let lastSide: boolean | null = null;
  while (unsatisfied.candidate - satisfied.candidate > 1) {
    const span = unsatisfied.candidate - satisfied.candidate;
    const candidate =
      slowStepCount >= SLOW_STEP_LIMIT
        ? satisfied.candidate + Math.floor(span / HALVING_DIVISOR)
        : interpolated(satisfied, unsatisfied);
    const value = valueAt(candidate);
    const isSatisfied = value >= threshold;
    const isRepeated = lastSide === isSatisfied;
    if (isSatisfied) {
      satisfied = { candidate, distance: value - threshold };
      unsatisfied = isRepeated ? halved(unsatisfied) : unsatisfied;
    } else {
      unsatisfied = { candidate, distance: threshold - value };
      satisfied = isRepeated ? halved(satisfied) : satisfied;
    }
    lastSide = isSatisfied;
    const isSlow = (unsatisfied.candidate - satisfied.candidate) * HALVING_DIVISOR > span;
    slowStepCount = isSlow ? slowStepCount + 1 : 0;
  }
  return satisfied.candidate;
}

function halved(probe: Probe): Probe {
  return { ...probe, distance: probe.distance / HALVING_DIVISOR };
}

function interpolated(satisfied: Probe, unsatisfied: Probe): number {
  const span = unsatisfied.candidate - satisfied.candidate;
  const fraction = satisfied.distance / (satisfied.distance + unsatisfied.distance);
  const step = Number.isFinite(fraction)
    ? Math.round(fraction * span)
    : Math.floor(span / HALVING_DIVISOR);
  return Math.min(
    unsatisfied.candidate - 1,
    Math.max(satisfied.candidate + 1, satisfied.candidate + step),
  );
}

type Probe = { readonly candidate: number; readonly distance: number };
