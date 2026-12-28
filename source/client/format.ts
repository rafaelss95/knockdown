import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { centsToInput } from '#source/contract/money-text';

const TYPED_AMOUNT_PATTERN = /^(-?)(\d{1,13})(?:[.,](\d{1,2}))?$/u;
const TYPED_COUNT_PATTERN = /^\d{1,6}$/u;
const CENTS_PER_REAL = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const FRACTION_DIGIT_COUNT = 2;
const JOINING_SPACE = '\u{A0}';
const GROUPED_BRAZILIAN_AMOUNT = /^-?\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/u;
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
const localDateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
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
  return `${wholeFormat.format(squareDecimeters / SQUARE_DECIMETERS_PER_SQUARE_METER)}${JOINING_SPACE}m²`;
}

export function formatArea(squareDecimeters: number): string {
  return `${decimalFormat.format(squareDecimeters / SQUARE_DECIMETERS_PER_SQUARE_METER)}${JOINING_SPACE}m²`;
}

export function formatDateTime(isoText: string): string {
  return dateFormat.format(instantFrom(isoText));
}

export function formatShortDate(isoDate: string): string {
  return shortDateFormat.format(midnightOf(isoDate));
}

export function formatShortMoment(isoText: string): string {
  return shortMomentFormat.format(instantFrom(isoText));
}

export function formatLocalDay(isoText: string): string {
  return localDayFormat.format(instantFrom(isoText));
}

export function formatLocalDate(isoText: string): string {
  return localDateFormat.format(instantFrom(isoText));
}

export function formatCalendarDay(isoTime: string): string {
  return calendarDateFormat.format(instantFrom(isoTime));
}

export function formatCalendarDate(isoDate: string): string {
  return calendarDateFormat.format(midnightOf(isoDate));
}

export function centsToField(amountInCents: number | null): string {
  return (centsToInput(amountInCents) ?? '').replace('.', ',');
}

export function countToField(count: number | null): string {
  return count == null ? '' : String(count);
}

export function basisPointsToField(basisPoints: number | null): string {
  return centsToField(basisPoints);
}

export function parseCents(text: string): number | null {
  const compact = text.trim().replaceAll(' ', '');
  const ungrouped = GROUPED_BRAZILIAN_AMOUNT.test(compact)
    ? compact.replaceAll('.', '').replace(',', '.')
    : compact;
  const match = TYPED_AMOUNT_PATTERN.exec(ungrouped);
  if (match == null) {
    return null;
  }
  const [, sign, whole, fraction] = match;
  const cents =
    numberFrom(whole) * CENTS_PER_REAL +
    numberFrom((fraction ?? '').padEnd(FRACTION_DIGIT_COUNT, '0'));
  return sign === '-' ? -cents : cents;
}

export function parseBasisPoints(text: string): number | null {
  return parseCents(text);
}

export function parseWholeNumber(text: string): number | null {
  return TYPED_COUNT_PATTERN.test(text.trim()) ? numberFrom(text.trim()) : null;
}

function midnightOf(isoDate: string): Date {
  return instantFrom(`${isoDate}T00:00:00.000Z`);
}
