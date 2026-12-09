const HALVING_DIVISOR = 2;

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
