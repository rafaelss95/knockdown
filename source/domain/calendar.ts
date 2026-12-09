const calendarDatePattern = /^\d{4}-\d{2}-\d{2}$/u;

export function isCalendarDate(text: string): boolean {
  if (!calendarDatePattern.test(text)) {
    return false;
  }
  const date = new Date(`${text}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}
