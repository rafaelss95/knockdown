import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';

const DIGIT_GAP_PATTERN = /\D/gu;
const DECIMAL_GAP_PATTERN = /[^\d,]/gu;
const LEADING_ZERO_PATTERN = /^0+(?=\d)/u;
const THOUSAND_GAP_PATTERN = /\B(?=(?:\d{3})+(?!\d))/gu;
const SIGNIFICANT_DIGIT_PATTERN = /[1-9]/u;
const POSTAL_CODE_LENGTH = 8;
const POSTAL_CODE_PREFIX_LENGTH = 5;
const DECIMAL_DIGIT_COUNT = 2;
const MAXIMUM_PERCENT = 100;

export function keptText(text: string): string {
  return text;
}

export function digitsOnly(text: string): string {
  return text.replaceAll(DIGIT_GAP_PATTERN, '');
}

export function groupedDecimal(text: string): string {
  const kept = text.replaceAll(DECIMAL_GAP_PATTERN, '');
  const [whole = '', ...rest] = kept.split(',');
  const trimmed = whole.replace(LEADING_ZERO_PATTERN, '');
  const digits = trimmed.length === 0 && kept.includes(',') ? '0' : trimmed;
  const grouped = digits.replaceAll(THOUSAND_GAP_PATTERN, '.');
  return kept.includes(',') ? `${grouped},${rest.join('').slice(0, DECIMAL_DIGIT_COUNT)}` : grouped;
}

export function percentText(text: string): string {
  const grouped = groupedDecimal(text);
  const [whole = '', decimals = ''] = grouped.replaceAll('.', '').split(',');
  const wholeNumber = numberOrNull(whole) ?? 0;
  const isOverWhole = wholeNumber === MAXIMUM_PERCENT && SIGNIFICANT_DIGIT_PATTERN.test(decimals);
  return wholeNumber > MAXIMUM_PERCENT || isOverWhole ? String(MAXIMUM_PERCENT) : grouped;
}

export function postalCodeText(text: string): string {
  const digits = digitsOnly(text).slice(0, POSTAL_CODE_LENGTH);
  return digits.length > POSTAL_CODE_PREFIX_LENGTH
    ? `${digits.slice(0, POSTAL_CODE_PREFIX_LENGTH)}-${digits.slice(POSTAL_CODE_PREFIX_LENGTH)}`
    : digits;
}
