const CENTS_PER_REAL = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const FRACTION_DIGIT_COUNT = 2;
const moneyFormat = new Intl.NumberFormat("en-US", { currency: "BRL", style: "currency" });
const decimalFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: FRACTION_DIGIT_COUNT,
  minimumFractionDigits: FRACTION_DIGIT_COUNT,
});
const calendarDateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export function formatMoney(amountInCents: number | null): string {
  return amountInCents == null ? "" : moneyFormat.format(amountInCents / CENTS_PER_REAL);
}

export function formatPercent(basisPoints: number | null): string {
  return basisPoints == null
    ? ""
    : `${decimalFormat.format(basisPoints / BASIS_POINTS_PER_PERCENT)}%`;
}

export function formatArea(squareDecimeters: number | null): string {
  if (squareDecimeters == null) {
    return "";
  }
  return `${decimalFormat.format(squareDecimeters / SQUARE_DECIMETERS_PER_SQUARE_METER)} m²`;
}

export function formatDateTime(isoText: string): string {
  return dateFormat.format(new Date(isoText));
}

export function formatCalendarDate(isoDate: string): string {
  return calendarDateFormat.format(new Date(`${isoDate}T00:00:00.000Z`));
}

export function centsToInput(amountInCents: number | null): string {
  if (amountInCents == null) {
    return "";
  }
  const sign = amountInCents < 0 ? "-" : "";
  const magnitude = Math.abs(amountInCents);
  const reais = Math.trunc(magnitude / CENTS_PER_REAL);
  const cents = String(magnitude % CENTS_PER_REAL).padStart(FRACTION_DIGIT_COUNT, "0");
  return `${sign}${String(reais)}.${cents}`;
}

export function basisPointsToInput(basisPoints: number | null): string {
  return centsToInput(basisPoints);
}

export function parseCents(text: string): number | null {
  const match = /^(-?)(\d{1,13})(?:[.,](\d{1,2}))?$/u.exec(text.trim().replaceAll(" ", ""));
  if (match == null) {
    return null;
  }
  const [, sign, whole, fraction] = match;
  const cents =
    Number(whole) * CENTS_PER_REAL + Number((fraction ?? "").padEnd(FRACTION_DIGIT_COUNT, "0"));
  return sign === "-" ? -cents : cents;
}

export function parseBasisPoints(text: string): number | null {
  return parseCents(text);
}

export function parseWholeNumber(text: string): number | null {
  return /^\d{1,6}$/u.test(text.trim()) ? Number(text.trim()) : null;
}
