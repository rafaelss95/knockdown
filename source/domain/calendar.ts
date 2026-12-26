import { calendarDateOrNull, instantFrom } from '@rafaelss95/toolkit/parsed-date';

const CLOCK_TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/u;
const CALENDAR_DATE_LENGTH = 10;
const AUCTION_TIME_ZONE = '-03:00';
const AUCTION_CLOCK_SHIFT_IN_MILLISECONDS = -10_800_000;
export const DAY_IN_MILLISECONDS = 86_400_000;
export const DAILY_RUN_CLOCK_TIME = '06:00';

export function isCalendarDate(text: string): boolean {
  return calendarDateOrNull(text) != null;
}

export function isClockTime(text: string): boolean {
  return CLOCK_TIME_PATTERN.test(text);
}

export function auctionDateOf(isoTime: string): string {
  return dateTextOf(new Date(instantFrom(isoTime).getTime() + AUCTION_CLOCK_SHIFT_IN_MILLISECONDS));
}

export function auctionInstant(date: string, time: string): Date {
  return instantFrom(`${date}T${time}:00${AUCTION_TIME_ZONE}`);
}

export function dayCountBetween(from: string, to: string): number {
  return Math.round((midnightOf(to).getTime() - midnightOf(from).getTime()) / DAY_IN_MILLISECONDS);
}

export function calendarDateOf(isoTime: string): string {
  return dateTextOf(instantFrom(isoTime));
}

export function midnightOf(date: string): Date {
  return instantFrom(`${date}T00:00:00.000Z`);
}

export function shiftedDate(date: string, dayCount: number): string {
  const shifted = midnightOf(date);
  shifted.setUTCDate(shifted.getUTCDate() + dayCount);
  return dateTextOf(shifted);
}

export function weekDayOf(date: string): number {
  return midnightOf(date).getUTCDay();
}

function dateTextOf(instant: Date): string {
  return instant.toISOString().slice(0, CALENDAR_DATE_LENGTH);
}
