import { expect, test } from 'vitest';
import { largestAtLeast, largestSatisfying } from '#source/domain/bisection.ts';

const LIMIT = 37;
const HIGHEST = 100;
const SINGLE_POINT = 5;
const LINEAR_START = 1_178_370_000;
const LINEAR_SLOPE = 1.07;
const LINEAR_HIGHEST = 1_178_370_000;
const KINK = 400_000_000;
const BISECTION_PROBE_COUNT = 30;

test('finds the largest integer that satisfies a monotonic condition', () => {
  expect({
    always: largestSatisfying(0, HIGHEST, () => true),
    boundary: largestSatisfying(0, HIGHEST, (candidate) => candidate <= LIMIT),
    never: largestSatisfying(0, HIGHEST, (candidate) => candidate < 0),
    single: largestSatisfying(SINGLE_POINT, SINGLE_POINT, () => true),
  }).toEqual({ always: 100, boundary: 37, never: null, single: 5 });
});

test('finds the largest candidate whose value reaches a threshold with few probes', () => {
  let probeCount = 0;
  const valueAt = (candidate: number): number => {
    probeCount += 1;
    return LINEAR_START - candidate * LINEAR_SLOPE - (candidate > KINK ? candidate - KINK : 0);
  };
  const found = largestAtLeast(0, LINEAR_HIGHEST, 0, valueAt);
  expect(found).toBe(largestSatisfying(0, LINEAR_HIGHEST, (candidate) => valueAt(candidate) >= 0));
  probeCount = 0;
  largestAtLeast(0, LINEAR_HIGHEST, 0, valueAt);
  expect(probeCount).toBeLessThan(BISECTION_PROBE_COUNT);
  expect({
    always: largestAtLeast(0, HIGHEST, 0, () => 1),
    endless: largestAtLeast(0, HIGHEST, 0, (candidate) =>
      candidate <= LIMIT ? 1 : Number.NEGATIVE_INFINITY,
    ),
    never: largestAtLeast(0, HIGHEST, 0, () => -1),
    plateau: largestAtLeast(0, HIGHEST, 0, (candidate) => (candidate <= LIMIT ? 0 : -1)),
  }).toEqual({ always: 100, endless: 37, never: null, plateau: 37 });
});
