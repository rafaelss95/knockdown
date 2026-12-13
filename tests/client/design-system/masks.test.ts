import { expect, test } from 'vitest';
import {
  digitsOnly,
  groupedDecimal,
  keptText,
  percentText,
  postalCodeText,
} from '#source/client/design-system/masks';

const FLOOR_TEXT = '4º andar';
const PLAIN_TEXT = ' Rua ';

test('groups an amount, keeps two decimals and starts a bare comma at zero', () => {
  expect(groupedDecimal('1234567,891')).toBe('1.234.567,89');
  expect(groupedDecimal('R$ 0012')).toBe('12');
  expect(groupedDecimal(',')).toBe('0,');
  expect(groupedDecimal(',75')).toBe('0,75');
  expect(groupedDecimal('abc')).toBe('');
});

test('stops a percentage at 100', () => {
  expect(percentText('')).toBe('');
  expect(percentText('0,5')).toBe('0,5');
  expect(percentText('100')).toBe('100');
  expect(percentText('100,01')).toBe('100');
  expect(percentText('1000')).toBe('100');
});

test('keeps digits, shapes the postal code and leaves plain text alone', () => {
  expect(digitsOnly(FLOOR_TEXT)).toBe('4');
  expect(postalCodeText('49000')).toBe('49000');
  expect(postalCodeText('490001234')).toBe('49000-123');
  expect(keptText(PLAIN_TEXT)).toBe(PLAIN_TEXT);
});
