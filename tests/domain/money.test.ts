import { expect, test } from 'vitest';
import {
  flooredQuotient,
  medianInCents,
  percentageOfAmount,
  ratioInBasisPoints,
  roundedQuotient,
  splitByWeights,
  WHOLE_IN_BASIS_POINTS,
} from '#source/domain/money';
import { totalOf } from '#source/domain/total';
import {
  REFERENCE_AGGREGATE_COST_IN_CENTS,
  REFERENCE_BID_IN_CENTS,
} from '#tests/support/reference-example';

const COMMISSION_IN_BASIS_POINTS = 500;
const HALF_IN_BASIS_POINTS = 5000;
const PROFIT_IN_CENTS = 2_286_911;
const TOTAL_COST_IN_CENTS = 11_213_089;
const LARGER_BID_SHARE_IN_CENTS = 2_618_560;
const SMALLER_BID_SHARE_IN_CENTS = 2_618_559;
const LARGER_PROFIT_QUARTER_IN_CENTS = 571_728;
const SMALLER_PROFIT_QUARTER_IN_CENTS = 571_727;
const LOSS_IN_CENTS = -100;
const LOSS_SHARE_IN_CENTS = -33;
const LARGER_LOSS_SHARE_IN_CENTS = -34;
const DIVIDEND = 7n;
const DIVISOR = 2n;
const RANDOM_CASE_COUNT = 200;
const RANDOM_SEED = 17;
const RANDOM_MULTIPLIER = 1_103_515_245;
const RANDOM_INCREMENT = 12_345;
const RANDOM_MODULUS = 2_147_483_648;
const MAXIMUM_RANDOM_WEIGHT = 9;
const MAXIMUM_RANDOM_AMOUNT_IN_CENTS = 99_999_999;
const AMOUNT_PAST_SAFE_PRODUCTS_IN_CENTS = 9_007_199_254_740_000;
const EVEN_DENOMINATOR = 20_000;

test('rounds a percentage of an amount half away from zero', () => {
  expect({
    commission: percentageOfAmount(REFERENCE_BID_IN_CENTS, COMMISSION_IN_BASIS_POINTS),
    half: percentageOfAmount(1, HALF_IN_BASIS_POINTS),
    negativeHalf: percentageOfAmount(-1, HALF_IN_BASIS_POINTS),
  }).toStrictEqual({ commission: 392_784, half: 1, negativeHalf: -1 });
});

test('rounds ratios to basis points and refuses an empty denominator', () => {
  expect({
    loss: ratioInBasisPoints(-PROFIT_IN_CENTS, TOTAL_COST_IN_CENTS),
    profit: ratioInBasisPoints(PROFIT_IN_CENTS, TOTAL_COST_IN_CENTS),
    zero: ratioInBasisPoints(1, 0),
  }).toStrictEqual({ loss: -2040, profit: 2040, zero: null });
});

test('floors and rounds big integer quotients', () => {
  expect({
    floorNegative: flooredQuotient(-DIVIDEND, DIVISOR),
    floorPositive: flooredQuotient(DIVIDEND, DIVISOR),
    roundNegative: roundedQuotient(-DIVIDEND, DIVISOR),
    roundPositive: roundedQuotient(DIVIDEND, DIVISOR),
  }).toStrictEqual({ floorNegative: -4n, floorPositive: 3n, roundNegative: -4, roundPositive: 4 });
});

test('takes the middle amount of a list in any order', () => {
  expect(medianInCents([SMALLER_BID_SHARE_IN_CENTS, TOTAL_COST_IN_CENTS, PROFIT_IN_CENTS])).toBe(
    SMALLER_BID_SHARE_IN_CENTS,
  );
});

test('takes the rounded mean of the middle pair of an even list', () => {
  expect(
    medianInCents([
      TOTAL_COST_IN_CENTS,
      LARGER_BID_SHARE_IN_CENTS,
      PROFIT_IN_CENTS,
      SMALLER_BID_SHARE_IN_CENTS,
    ]),
  ).toBe(LARGER_BID_SHARE_IN_CENTS);
});

test('splits the reference bid and profit with the largest remainder method', () => {
  expect(splitByWeights(REFERENCE_BID_IN_CENTS, [1, 1, 1])).toStrictEqual([
    LARGER_BID_SHARE_IN_CENTS,
    SMALLER_BID_SHARE_IN_CENTS,
    SMALLER_BID_SHARE_IN_CENTS,
  ]);
  expect(splitByWeights(PROFIT_IN_CENTS, [1, 1, 1, 1])).toStrictEqual([
    LARGER_PROFIT_QUARTER_IN_CENTS,
    LARGER_PROFIT_QUARTER_IN_CENTS,
    LARGER_PROFIT_QUARTER_IN_CENTS,
    SMALLER_PROFIT_QUARTER_IN_CENTS,
  ]);
  expect(splitByWeights(LOSS_IN_CENTS, [1, 1, 1])).toStrictEqual([
    LOSS_SHARE_IN_CENTS,
    LOSS_SHARE_IN_CENTS,
    LARGER_LOSS_SHARE_IN_CENTS,
  ]);
  expect(splitByWeights(REFERENCE_AGGREGATE_COST_IN_CENTS, [0, 1])).toStrictEqual([
    0,
    REFERENCE_AGGREGATE_COST_IN_CENTS,
  ]);
});

test('rejects weights that cannot split an amount', () => {
  expect(() => splitByWeights(1, [])).toThrow(RangeError);
  expect(() => splitByWeights(1, [0, 0])).toThrow(RangeError);
  expect(() => splitByWeights(1, [-1, 1, 1])).toThrow(RangeError);
});

function randomIntegers(): (limit: number) => number {
  let seed = RANDOM_SEED;
  return (limit) => {
    seed = (seed * RANDOM_MULTIPLIER + RANDOM_INCREMENT) % RANDOM_MODULUS;
    return seed % (limit + 1);
  };
}

test('rounds every percentage and ratio as the exact integer division does', () => {
  const next = randomIntegers();
  const amounts = [0, 1, -1, EVEN_DENOMINATOR, AMOUNT_PAST_SAFE_PRODUCTS_IN_CENTS];
  for (let index = 0; index < RANDOM_CASE_COUNT; index += 1) {
    amounts.push(next(MAXIMUM_RANDOM_AMOUNT_IN_CENTS), -next(MAXIMUM_RANDOM_AMOUNT_IN_CENTS));
  }
  const whole = BigInt(WHOLE_IN_BASIS_POINTS);
  for (const amount of amounts) {
    for (const rate of [0, 1, HALF_IN_BASIS_POINTS, next(WHOLE_IN_BASIS_POINTS)]) {
      expect(percentageOfAmount(amount, rate)).toBe(
        roundedQuotient(BigInt(amount) * BigInt(rate), whole),
      );
    }
    for (const denominator of [1, EVEN_DENOMINATOR, next(MAXIMUM_RANDOM_AMOUNT_IN_CENTS) + 1]) {
      expect(ratioInBasisPoints(amount, denominator)).toBe(
        roundedQuotient(BigInt(amount) * whole, BigInt(denominator)),
      );
    }
  }
});

test('keeps every split equal to its total', () => {
  const next = randomIntegers();
  for (let index = 0; index < RANDOM_CASE_COUNT; index += 1) {
    const amount = next(MAXIMUM_RANDOM_AMOUNT_IN_CENTS) - next(MAXIMUM_RANDOM_AMOUNT_IN_CENTS);
    const weights = [
      next(MAXIMUM_RANDOM_WEIGHT) + 1,
      next(MAXIMUM_RANDOM_WEIGHT),
      next(MAXIMUM_RANDOM_WEIGHT),
    ];
    const parts = splitByWeights(amount, weights);
    expect(totalOf(parts)).toBe(amount);
  }
});
