const calendarDatePattern = /^\d{4}-\d{2}-\d{2}$/u;
const CALENDAR_DATE_LENGTH = 10;

export function isCalendarDate(text: string): boolean {
  if (!calendarDatePattern.test(text)) {
    return false;
  }
  const date = new Date(`${text}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

export function calendarDateOf(isoTime: string): string {
  return isoTime.slice(0, CALENDAR_DATE_LENGTH);
}

export function shiftedDate(date: string, dayCount: number): string {
  const shifted = new Date(`${date}T00:00:00.000Z`);
  shifted.setUTCDate(shifted.getUTCDate() + dayCount);
  return calendarDateOf(shifted.toISOString());
}
