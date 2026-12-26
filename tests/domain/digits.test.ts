import { expect, test } from 'vitest';
import { digitsOf } from '#source/domain/digits';

test('keeps only the digits of a text', () => {
  expect(digitsOf('01310-100')).toBe('01310100');
  expect(digitsOf('')).toBe('');
});
