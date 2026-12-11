const POSTAL_CODE_LENGTH = 8;
const POSTAL_CODE_PREFIX_LENGTH = 5;
const DECIMAL_DIGIT_COUNT = 2;

export function keptText(text: string): string {
  return text;
}

export function digitsOnly(text: string): string {
  return text.replaceAll(/\D/gu, '');
}

export function groupedDecimal(text: string): string {
  const kept = text.replaceAll(/[^\d,]/gu, '');
  const [whole = '', ...rest] = kept.split(',');
  const trimmed = whole.replace(/^0+(?=\d)/u, '');
  const digits = trimmed.length === 0 && kept.includes(',') ? '0' : trimmed;
  const grouped = digits.replaceAll(/\B(?=(?:\d{3})+(?!\d))/gu, '.');
  return kept.includes(',') ? `${grouped},${rest.join('').slice(0, DECIMAL_DIGIT_COUNT)}` : grouped;
}

export function postalCodeText(text: string): string {
  const digits = digitsOnly(text).slice(0, POSTAL_CODE_LENGTH);
  return digits.length > POSTAL_CODE_PREFIX_LENGTH
    ? `${digits.slice(0, POSTAL_CODE_PREFIX_LENGTH)}-${digits.slice(POSTAL_CODE_PREFIX_LENGTH)}`
    : digits;
}
