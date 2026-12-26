import { expect, test } from 'vitest';
import { isValidSelection, MAXIMUM_SELECTED_COUNT } from '#source/domain/lot-selection';

function lotIds(count: number): ReadonlyArray<string> {
  return Array.from({ length: count }, (_value, index) => `lot-${String(index)}`);
}

test('accepts from one lot up to the batch limit, without repeats or blank ids', () => {
  expect(isValidSelection(lotIds(1))).toBe(true);
  expect(isValidSelection(lotIds(MAXIMUM_SELECTED_COUNT))).toBe(true);
  expect(isValidSelection(lotIds(MAXIMUM_SELECTED_COUNT + 1))).toBe(false);
  expect(isValidSelection([])).toBe(false);
  expect(isValidSelection(['lot-1', 'lot-1'])).toBe(false);
  expect(isValidSelection(['lot-1', ''])).toBe(false);
});
