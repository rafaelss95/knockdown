import type { Lot } from '#source/domain/lot.ts';
import {
  addressPatterns,
  CaixaColumn,
  caixaPhotoUrl,
  descriptionPatterns,
  kindFromDescription,
  saleTypeFromText,
} from '#source/adapters/caixa/caixa-format.ts';
import { ListProblem, RowProblem } from '#source/contract/list-import.ts';
import { LotSource, normalizedPlaceName, PropertyKind } from '#source/domain/lot.ts';

const CENTS_PER_REAL = 100;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const SEPARATOR = ';';
const FRACTION_DIGIT_COUNT = 2;
const FIRST_LINE_NUMBER = 1;
const UNIT_WITH_FLOOR_LENGTH = 3;
const UNITS_PER_FLOOR = 100;
const requiredColumns = Object.values(CaixaColumn);

export function decodeListFile(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return Array.from(bytes, (byte) => String.fromCodePoint(byte)).join('');
  }
}

export function hasCaixaHeader(text: string): boolean {
  return text.split(/\r?\n/u).some((line) => isHeader(line));
}

export function readCaixaList(text: string): CaixaList {
  const lines = text.split(/\r?\n/u);
  return readCaixaRows(lines, lines, FIRST_LINE_NUMBER);
}

export function readCaixaRows(
  headLines: readonly string[],
  lines: readonly string[],
  firstLineNumber: number,
): CaixaList {
  const headerIndex = headLines.findIndex((line) => isHeader(line));
  if (headerIndex === -1) {
    return { lots: [], problem: ListProblem.MISSING_HEADER, rejectedRows: [] };
  }
  const columnIndexes = new Map(
    columnNames(headLines[headerIndex] ?? '').map((name, index) => [name, index]),
  );
  const headerLineNumber = headerIndex + FIRST_LINE_NUMBER;
  const lots: Lot[] = [];
  const rejectedRows: RejectedRow[] = [];
  for (const [index, line] of lines.entries()) {
    const lineNumber = firstLineNumber + index;
    if (lineNumber <= headerLineNumber || line.trim().length === 0) {
      continue;
    }
    const row = cells(line);
    const problem = rowProblem(row, columnIndexes);
    if (problem != null) {
      rejectedRows.push({ lineNumber, problem });
      continue;
    }
    lots.push(lotFrom(row, columnIndexes));
  }
  return { lots, problem: null, rejectedRows };
}

function isHeader(line: string): boolean {
  const names = columnNames(line);
  return requiredColumns.every((column) => names.includes(column));
}

function columnNames(line: string): string[] {
  return cells(line).map((cell) =>
    normalizedPlaceName(cell)
      .replaceAll(/[^a-z ]/gu, '')
      .trim(),
  );
}

function cells(line: string): string[] {
  return line.split(SEPARATOR).map((cell) => cell.trim());
}

function rowProblem(
  row: readonly string[],
  columns: ReadonlyMap<string, number>,
): RowProblem | null {
  if (identifierOf(row, columns).length === 0) {
    return RowProblem.MISSING_IDENTIFIER;
  }
  if (!/^[A-Z]{2}$/u.test(stateOf(row, columns))) {
    return RowProblem.INVALID_STATE;
  }
  return null;
}

function identifierOf(row: readonly string[], columns: ReadonlyMap<string, number>): string {
  return cellOf(row, columns, CaixaColumn.IDENTIFIER).replaceAll(/\D/gu, '');
}

function stateOf(row: readonly string[], columns: ReadonlyMap<string, number>): string {
  return cellOf(row, columns, CaixaColumn.STATE).toUpperCase();
}

function cellOf(
  row: readonly string[],
  columns: ReadonlyMap<string, number>,
  column: CaixaColumn,
): string {
  return row[columns.get(column) ?? -1] ?? '';
}

function lotFrom(row: readonly string[], columns: ReadonlyMap<string, number>): Lot {
  const read = (column: CaixaColumn): string => cellOf(row, columns, column);
  const description = read(CaixaColumn.DESCRIPTION);
  const normalizedDescription = normalizedPlaceName(description);
  const city = read(CaixaColumn.CITY);
  const kind = kindFromDescription(normalizedDescription);
  const totalArea = area(normalizedDescription, descriptionPatterns.totalArea);
  const landArea =
    kind === PropertyKind.LAND ? area(normalizedDescription, descriptionPatterns.landArea) : null;
  return {
    address: read(CaixaColumn.ADDRESS),
    appraisalValueInCents: brazilianAmount(read(CaixaColumn.APPRAISAL)),
    bathroomCount: wholeNumber(normalizedDescription, descriptionPatterns.bathrooms),
    bedroomCount: wholeNumber(normalizedDescription, descriptionPatterns.bedrooms),
    city: city.length === 0 ? null : city,
    description,
    discountInBasisPoints: percentage(read(CaixaColumn.DISCOUNT)),
    floorNumber: kind === PropertyKind.APARTMENT ? floorOf(read(CaixaColumn.ADDRESS)) : null,
    hasElevator: null,
    kind,
    link: read(CaixaColumn.LINK),
    neighborhood: read(CaixaColumn.NEIGHBORHOOD),
    parkingSpaceCount: wholeNumber(normalizedDescription, descriptionPatterns.parking),
    photoLink: caixaPhotoUrl(identifierOf(row, columns)),
    priceInCents: brazilianAmount(read(CaixaColumn.PRICE)),
    privateAreaInSquareDecimeters: area(normalizedDescription, descriptionPatterns.privateArea),
    recordNumber: '',
    saleType: saleTypeFromText(normalizedPlaceName(read(CaixaColumn.SALE_TYPE))),
    source: LotSource.CAIXA,
    sourceIdentifier: identifierOf(row, columns),
    state: stateOf(row, columns),
    totalAreaInSquareDecimeters: totalArea ?? landArea,
  };
}

export function brazilianAmount(text: string): number | null {
  const match = /^(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})$/u.exec(text.trim());
  if (match == null) {
    return null;
  }
  const [, whole, cents] = match;
  return Number((whole ?? '').replaceAll('.', '')) * CENTS_PER_REAL + Number(cents);
}

function percentage(text: string): number | null {
  const match = /^(\d{1,3})(?:[.,](\d{1,2}))?$/u.exec(text.trim());
  if (match == null) {
    return null;
  }
  const [, whole, fraction] = match;
  return (
    Number(whole) * BASIS_POINTS_PER_PERCENT +
    Number((fraction ?? '').padEnd(FRACTION_DIGIT_COUNT, '0'))
  );
}

function area(description: string, pattern: RegExp): number | null {
  const value = pattern.exec(description)?.[1] ?? null;
  if (value == null) {
    return null;
  }
  const squareDecimeters = Math.round(Number(value) * SQUARE_DECIMETERS_PER_SQUARE_METER);
  return Number.isFinite(squareDecimeters) && squareDecimeters > 0 ? squareDecimeters : null;
}

function floorOf(address: string): number | null {
  const normalized = normalizedPlaceName(address);
  if (addressPatterns.groundFloor.test(normalized)) {
    return 0;
  }
  const [, unit] = addressPatterns.apartment.exec(normalized) ?? [];
  if (unit == null) {
    return null;
  }
  if (unit.length === UNIT_WITH_FLOOR_LENGTH - 1 && unit.startsWith('0')) {
    return 0;
  }
  return unit.length >= UNIT_WITH_FLOOR_LENGTH ? Math.floor(Number(unit) / UNITS_PER_FLOOR) : null;
}

function wholeNumber(description: string, pattern: RegExp): number | null {
  const digits = pattern.exec(description)?.[1] ?? null;
  return digits == null ? null : Number(digits);
}

export type CaixaList = {
  lots: readonly Lot[];
  problem: ListProblem | null;
  rejectedRows: readonly RejectedRow[];
};

export type RejectedRow = {
  lineNumber: number;
  problem: RowProblem;
};
