import { expect, test } from 'vitest';
import {
  digitsOnly,
  groupedDecimal,
  keptText,
  postalCodeText,
} from '#source/client/design-system/fields/masks.ts';

test('groups an amount, keeps two decimals and starts a bare comma at zero', () => {
  expect(groupedDecimal('1234567,891')).toBe('1.234.567,89');
  expect(groupedDecimal('R$ 0012')).toBe('12');
  expect(groupedDecimal(',')).toBe('0,');
  expect(groupedDecimal(',75')).toBe('0,75');
  expect(groupedDecimal('abc')).toBe('');
});

test('keeps digits, shapes the CEP and leaves plain text alone', () => {
  expect(digitsOnly('4º andar')).toBe('4');
  expect(postalCodeText('49000')).toBe('49000');
  expect(postalCodeText('490001234')).toBe('49000-123');
  expect(keptText(' Rua ')).toBe(' Rua ');
});
