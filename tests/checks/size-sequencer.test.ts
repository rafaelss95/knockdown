import { expect, test } from 'vitest';
import { evenShares, weightedSize } from '#source/checks/size-sequencer';

const FILE_LENGTH_IN_BYTES = 100;
const SHARE_COUNT = 2;
const files = [
  { path: 'a.test.ts', size: 10 },
  { path: 'b.test.ts', size: 60 },
  { path: 'c.test.ts', size: 30 },
  { path: 'd.test.ts', size: 20 },
];

test('gives each file to one share and keeps the sizes even', () => {
  const shares = evenShares(files, SHARE_COUNT);
  expect(shares.map((shareFiles) => shareFiles.map(({ path }) => path))).toStrictEqual([
    ['b.test.ts'],
    ['c.test.ts', 'd.test.ts', 'a.test.ts'],
  ]);
});

test('makes the same shares from another order of the files', () =>
  expect(evenShares(files.toReversed(), SHARE_COUNT)).toStrictEqual(
    evenShares(files, SHARE_COUNT),
  ));

test('counts a screen test as heavier than another test of the same size', () => {
  expect(weightedSize('worker', FILE_LENGTH_IN_BYTES)).toBe(FILE_LENGTH_IN_BYTES);
  expect(weightedSize('client', FILE_LENGTH_IN_BYTES)).toBeGreaterThan(FILE_LENGTH_IN_BYTES);
});
