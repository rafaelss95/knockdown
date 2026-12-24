const calendarDatePattern = /^\d{4}-\d{2}-\d{2}$/u;
const clockTimePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/u;
const CALENDAR_DATE_LENGTH = 10;
const AUCTION_TIME_ZONE = '-03:00';
const AUCTION_OFFSET_IN_MILLISECONDS = -10_800_000;
export const DAY_IN_MILLISECONDS = 86_400_000;
export const DAILY_RUN_CLOCK_TIME = '06:00';
export const DAILY_RUN_HOUR_IN_UTC = 9;

export function isCalendarDate(text: string): boolean {
  if (!calendarDatePattern.test(text)) {
    return false;
  }
  const date = new Date(`${text}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

export function isClockTime(text: string): boolean {
  return clockTimePattern.test(text);
}

export function auctionDateOf(isoTime: string): string {
  return calendarDateOf(
    new Date(Date.parse(isoTime) + AUCTION_OFFSET_IN_MILLISECONDS).toISOString(),
  );
}

export function auctionInstant(date: string, time: string): number {
  return Date.parse(`${date}T${time}:00${AUCTION_TIME_ZONE}`);
}

export function dayCountBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / DAY_IN_MILLISECONDS,
  );
}

export function calendarDateOf(isoTime: string): string {
  return isoTime.slice(0, CALENDAR_DATE_LENGTH);
}

export function shiftedDate(date: string, dayCount: number): string {
  const shifted = new Date(`${date}T00:00:00.000Z`);
  shifted.setUTCDate(shifted.getUTCDate() + dayCount);
  return calendarDateOf(shifted.toISOString());
}
