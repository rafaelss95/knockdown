const CENTS_PER_REAL = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const FRACTION_DIGIT_COUNT = 2;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const moneyFormat = new Intl.NumberFormat("pt-BR", { currency: "BRL", style: "currency" });
const decimalFormat = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: FRACTION_DIGIT_COUNT,
  minimumFractionDigits: FRACTION_DIGIT_COUNT,
});
const calendarDateFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const shortDateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});
const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export function formatArea(squareDecimeters: number | null): string {
  return squareDecimeters == null
    ? ""
    : `${decimalFormat.format(squareDecimeters / SQUARE_DECIMETERS_PER_SQUARE_METER)} m²`;
}

export function formatMoney(amountInCents: number | null): string {
  return amountInCents == null ? "" : moneyFormat.format(amountInCents / CENTS_PER_REAL);
}

export function formatPercent(basisPoints: number | null): string {
  return basisPoints == null
    ? ""
    : `${decimalFormat.format(basisPoints / BASIS_POINTS_PER_PERCENT)}%`;
}

export function formatDateTime(isoText: string): string {
  return dateFormat.format(new Date(isoText));
}

export function formatCalendarDate(isoDate: string): string {
  return calendarDateFormat.format(new Date(`${isoDate}T00:00:00.000Z`));
}

export function formatShortDate(isoDate: string): string {
  return shortDateFormat.format(new Date(`${isoDate}T00:00:00.000Z`));
}
