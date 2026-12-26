const CENTS_PER_REAL = 100;
const FRACTION_DIGIT_COUNT = 2;

export function centsToInput(amountInCents: number | null): string | null {
  if (amountInCents == null) {
    return null;
  }
  const sign = amountInCents < 0 ? '-' : '';
  const magnitude = Math.abs(amountInCents);
  const reais = Math.trunc(magnitude / CENTS_PER_REAL);
  const cents = String(magnitude % CENTS_PER_REAL).padStart(FRACTION_DIGIT_COUNT, '0');
  return `${sign}${String(reais)}.${cents}`;
}
