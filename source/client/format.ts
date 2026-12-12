const CENTS_PER_REAL = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const FRACTION_DIGIT_COUNT = 2;
const ISO_DATE_LENGTH = 10;
const groupedBrazilianAmount = /^-?\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/u;
const moneyFormat = new Intl.NumberFormat('pt-BR', { currency: 'BRL', style: 'currency' });
const wholeMoneyFormat = new Intl.NumberFormat('pt-BR', {
  currency: 'BRL',
  maximumFractionDigits: 0,
  style: 'currency',
});
const decimalFormat = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: FRACTION_DIGIT_COUNT,
  minimumFractionDigits: FRACTION_DIGIT_COUNT,
});
const wholeFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const calendarDateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});
const shortDateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'UTC',
});
const shortMomentFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
});
const localDayFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
});
const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export function formatWholeMoney(amountInCents: number): string {
  return wholeMoneyFormat.format(amountInCents / CENTS_PER_REAL);
}

export function formatMoney(amountInCents: number | null): string {
  return amountInCents == null ? '' : moneyFormat.format(amountInCents / CENTS_PER_REAL);
}

export function moneyOrDash(amountInCents: number | null): string {
  return amountInCents == null ? '-' : formatMoney(amountInCents);
}

export function formatPercent(basisPoints: number | null): string {
  return basisPoints == null
    ? ''
    : `${decimalFormat.format(basisPoints / BASIS_POINTS_PER_PERCENT)}%`;
}

export function formatWholePercent(basisPoints: number): string {
  return `${wholeFormat.format(basisPoints / BASIS_POINTS_PER_PERCENT)}%`;
}

export function formatWholeArea(squareDecimeters: number): string {
  return `${wholeFormat.format(squareDecimeters / SQUARE_DECIMETERS_PER_SQUARE_METER)} m²`;
}

export function formatArea(squareDecimeters: number | null): string {
  if (squareDecimeters == null) {
    return '';
  }
  return `${decimalFormat.format(squareDecimeters / SQUARE_DECIMETERS_PER_SQUARE_METER)} m²`;
}

export function formatDateTime(isoText: string): string {
  return dateFormat.format(new Date(isoText));
}

export function formatShortDate(isoDate: string): string {
  return shortDateFormat.format(new Date(`${isoDate}T00:00:00.000Z`));
}

export function formatShortMoment(isoText: string): string {
  return shortMomentFormat.format(new Date(isoText));
}

export function formatLocalDay(isoText: string): string {
  return localDayFormat.format(new Date(isoText));
}

export function formatCalendarDay(isoTime: string): string {
  return formatCalendarDate(isoTime.slice(0, ISO_DATE_LENGTH));
}

export function formatCalendarDate(isoDate: string): string {
  return calendarDateFormat.format(new Date(`${isoDate}T00:00:00.000Z`));
}

export function centsToInput(amountInCents: number | null): string {
  if (amountInCents == null) {
    return '';
  }
  const sign = amountInCents < 0 ? '-' : '';
  const magnitude = Math.abs(amountInCents);
  const reais = Math.trunc(magnitude / CENTS_PER_REAL);
  const cents = String(magnitude % CENTS_PER_REAL).padStart(FRACTION_DIGIT_COUNT, '0');
  return `${sign}${String(reais)}.${cents}`;
}

export function centsToField(amountInCents: number | null): string {
  return centsToInput(amountInCents).replace('.', ',');
}

export function basisPointsToField(basisPoints: number | null): string {
  return centsToField(basisPoints);
}

export function parseCents(text: string): number | null {
  const compact = text.trim().replaceAll(' ', '');
  const ungrouped = groupedBrazilianAmount.test(compact)
    ? compact.replaceAll('.', '').replace(',', '.')
    : compact;
  const match = /^(-?)(\d{1,13})(?:[.,](\d{1,2}))?$/u.exec(ungrouped);
  if (match == null) {
    return null;
  }
  const [, sign, whole, fraction] = match;
  const cents =
    Number(whole) * CENTS_PER_REAL + Number((fraction ?? '').padEnd(FRACTION_DIGIT_COUNT, '0'));
  return sign === '-' ? -cents : cents;
}

export function parseBasisPoints(text: string): number | null {
  return parseCents(text);
}

export function parseWholeNumber(text: string): number | null {
  return /^\d{1,6}$/u.test(text.trim()) ? Number(text.trim()) : null;
}
