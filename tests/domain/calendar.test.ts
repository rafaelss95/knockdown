import { expect, test } from "vitest";
import { calendarDateOf, isCalendarDate, shiftedDate } from "#source/domain/calendar.ts";

const WEEK_DAY_COUNT = 7;

test("reads calendar dates and moves them by whole days across months", () => {
  expect(isCalendarDate("2026-02-29")).toBe(false);
  expect(calendarDateOf("2026-12-09T23:59:59.000Z")).toBe("2026-12-09");
  expect(shiftedDate("2026-12-03", -WEEK_DAY_COUNT)).toBe("2026-11-26");
  expect(shiftedDate("2026-12-28", WEEK_DAY_COUNT)).toBe("2027-01-04");
});
