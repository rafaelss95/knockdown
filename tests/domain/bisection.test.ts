import { expect, test } from "vitest";
import { largestSatisfying } from "#source/domain/bisection.ts";

const LIMIT = 37;
const HIGHEST = 100;
const SINGLE_POINT = 5;

test("finds the largest integer that satisfies a monotonic condition", () => {
  expect({
    always: largestSatisfying(0, HIGHEST, () => true),
    boundary: largestSatisfying(0, HIGHEST, (candidate) => candidate <= LIMIT),
    never: largestSatisfying(0, HIGHEST, (candidate) => candidate < 0),
    single: largestSatisfying(SINGLE_POINT, SINGLE_POINT, () => true),
  }).toEqual({ always: 100, boundary: 37, never: null, single: 5 });
});
