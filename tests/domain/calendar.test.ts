import { expect, test } from 'vitest';
import {
  auctionDateOf,
  calendarDateOf,
  dayCountBetween,
  isCalendarDate,
  isClockTime,
  shiftedDate,
  weekDayOf,
} from '#source/domain/calendar';

const SATURDAY = 6;
const WEEK_DAY_COUNT = 7;

test('reads calendar dates and moves them by whole days across months', () => {
  expect(
    ['2028-02-29', '2026-02-29', '2026-1-01', ''].map((text) => isCalendarDate(text)),
  ).toStrictEqual([true, false, false, false]);
  expect(calendarDateOf('2026-12-09T23:59:59.000Z')).toBe('2026-12-09');
  expect(shiftedDate('2026-12-03', -WEEK_DAY_COUNT)).toBe('2026-11-26');
  expect(shiftedDate('2026-12-28', WEEK_DAY_COUNT)).toBe('2027-01-04');
  expect(weekDayOf('2026-12-26')).toBe(SATURDAY);
});

test('refuses a day that does not exist in place of moving it', () => {
  expect(() => shiftedDate('2026-02-30', 1)).toThrow(RangeError);
  expect(() => dayCountBetween('', '2026-12-26')).toThrow(RangeError);
});

test('reads auction times and days in Brazilian official time', () => {
  expect(isClockTime('09:30')).toBe(true);
  expect(isClockTime('24:00')).toBe(false);
  expect(isClockTime('9:30')).toBe(false);
  expect(auctionDateOf('2026-12-10T02:59:00.000Z')).toBe('2026-12-09');
  expect(auctionDateOf('2026-12-10T03:00:00.000Z')).toBe('2026-12-10');
  expect(dayCountBetween('2026-12-28', '2027-01-04')).toBe(WEEK_DAY_COUNT);
});
