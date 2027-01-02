import type { Row } from '#source/adapters/database/database';

export function textColumn(row: Row, column: string): string {
  const value = row[column];
  if (typeof value !== 'string') {
    throw new TypeError(`The column ${column} is not text.`);
  }
  return value;
}

export function integerColumn(row: Row, column: string): number {
  const value = row[column];
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new TypeError(`The column ${column} is not an integer.`);
  }
  return value;
}

export function nullableIntegerColumn(row: Row, column: string): number | null {
  return row[column] == null ? null : integerColumn(row, column);
}

export function nullableTextColumn(row: Row, column: string): string | null {
  return row[column] == null ? null : textColumn(row, column);
}

export const GROUP_OPPORTUNITIES = 'SELECT id FROM opportunities WHERE group_id = ?';

export function groupedBy<T>(
  rows: ReadonlyArray<Row>,
  column: string,
  mapper: (row: Row) => T,
): ReadonlyMap<string, T[]> {
  const grouped = new Map<string, T[]>();
  for (const row of rows) {
    const key = textColumn(row, column);
    const entries = grouped.get(key) ?? [];
    entries.push(mapper(row));
    grouped.set(key, entries);
  }
  return grouped;
}

export function booleanColumn(row: Row, column: string): boolean {
  return integerColumn(row, column) === 1;
}

export function enumMember<T extends string>(members: ReadonlyArray<T>, raw: string): T {
  const member = members.find((item) => item === raw) ?? null;
  if (member == null) {
    throw new TypeError(`The value ${raw} is not one of ${members.join(', ')}.`);
  }
  return member;
}

export function enumColumn<T extends string>(
  members: ReadonlyArray<T>,
  row: Row,
  column: string,
): T {
  return enumMember(members, textColumn(row, column));
}

export function nullableEnumColumn<T extends string>(
  members: ReadonlyArray<T>,
  row: Row,
  column: string,
): T | null {
  return row[column] == null ? null : enumColumn(members, row, column);
}

export function parseObject(text: string): Row {
  const parsed: unknown = JSON.parse(text);
  if (!isRow(parsed)) {
    throw new TypeError('The stored value is not an object.');
  }
  return parsed;
}

function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value != null && !Array.isArray(value);
}

export function textArray(row: Row, column: string): string[] {
  const value = row[column];
  if (!Array.isArray(value)) {
    throw new TypeError(`The column ${column} is not a list.`);
  }
  return value.map((item: unknown) => {
    if (typeof item !== 'string') {
      throw new TypeError(`The column ${column} holds a value that is not text.`);
    }
    return item;
  });
}

export function enumArray<T extends string>(
  members: ReadonlyArray<T>,
  row: Row,
  column: string,
): ReadonlyArray<T> {
  return textArray(row, column).map((item) => enumMember(members, item));
}

export function parseTextArray(text: string): ReadonlyArray<string> {
  const parsed: unknown = JSON.parse(text);
  return textArray({ items: parsed }, 'items');
}
