import { numberFrom, numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { Lot } from '#source/domain/lot';
import {
  addressPatterns,
  CaixaColumn,
  caixaPhotoUrl,
  descriptionPatterns,
  kindFromDescription,
  saleTypeFromText,
} from '#source/adapters/caixa/caixa-format';
import { ListProblem, RowProblem } from '#source/contract/list-import';
import { digitsOf } from '#source/domain/digits';
import { exactOrNull } from '#source/domain/exact-number';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { isApartment, isLand, LotSource, normalizedPlaceName } from '#source/domain/lot';

const LINE_BREAK_PATTERN = /\r?\n/u;
const PUNCTUATION_PATTERN = /[^a-z ]/gu;
const STATE_CODE_PATTERN = /^[A-Z]{2}$/u;
const AMOUNT_PATTERN = /^(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})$/u;
const DISCOUNT_PATTERN = /^(\d{1,3})(?:[.,](\d{1,2}))?$/u;
const CENTS_PER_REAL = 100;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const SEPARATOR = ';';
const FRACTION_DIGIT_COUNT = 2;
const FIRST_LINE_NUMBER = 1;
const UNIT_WITH_FLOOR_LENGTH = 3;
const UNITS_PER_FLOOR = 100;
const requiredColumns = Object.values(CaixaColumn);

export function hasCaixaHeader(text: string): boolean {
  return text.split(LINE_BREAK_PATTERN).some((line) => isHeader(line));
}

export function readCaixaRows(
  headLines: ReadonlyArray<string>,
  lines: ReadonlyArray<string>,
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

function columnNames(line: string): ReadonlyArray<string> {
  return cells(line).map((cell) =>
    normalizedPlaceName(cell).replaceAll(PUNCTUATION_PATTERN, '').trim(),
  );
}

function cells(line: string): ReadonlyArray<string> {
  return line.split(SEPARATOR).map((cell) => cell.trim());
}

function rowProblem(
  row: ReadonlyArray<string>,
  columns: ReadonlyMap<string, number>,
): RowProblem | null {
  if (identifierOf(row, columns).length === 0) {
    return RowProblem.MISSING_IDENTIFIER;
  }
  if (!STATE_CODE_PATTERN.test(stateOf(row, columns))) {
    return RowProblem.INVALID_STATE;
  }
  return null;
}

function identifierOf(row: ReadonlyArray<string>, columns: ReadonlyMap<string, number>): string {
  return digitsOf(cellOf(row, columns, CaixaColumn.IDENTIFIER));
}

function stateOf(row: ReadonlyArray<string>, columns: ReadonlyMap<string, number>): string {
  return cellOf(row, columns, CaixaColumn.STATE).toUpperCase();
}

function cellOf(
  row: ReadonlyArray<string>,
  columns: ReadonlyMap<string, number>,
  column: CaixaColumn,
): string {
  return row[columns.get(column) ?? -1] ?? '';
}

function lotFrom(row: ReadonlyArray<string>, columns: ReadonlyMap<string, number>): Lot {
  const read = (column: CaixaColumn): string => cellOf(row, columns, column);
  const description = read(CaixaColumn.DESCRIPTION);
  const normalizedDescription = normalizedPlaceName(description);
  const city = read(CaixaColumn.CITY);
  const kind = kindFromDescription(normalizedDescription);
  const totalArea = area(normalizedDescription, descriptionPatterns.totalArea);
  const landArea = isLand(kind) ? area(normalizedDescription, descriptionPatterns.landArea) : null;
  return {
    address: limited(read(CaixaColumn.ADDRESS), TextKind.LINE),
    appraisalValueInCents: brazilianAmount(read(CaixaColumn.APPRAISAL)),
    bathroomCount: wholeNumber(normalizedDescription, descriptionPatterns.bathrooms),
    bedroomCount: wholeNumber(normalizedDescription, descriptionPatterns.bedrooms),
    city: city.length === 0 ? null : limited(city, TextKind.LINE),
    description: limited(description, TextKind.DESCRIPTION),
    discountInBasisPoints: percentage(read(CaixaColumn.DISCOUNT)),
    floorNumber: isApartment(kind) ? floorOf(read(CaixaColumn.ADDRESS)) : null,
    hasElevator: null,
    kind,
    link: limited(read(CaixaColumn.LINK), TextKind.LINK),
    neighborhood: limited(read(CaixaColumn.NEIGHBORHOOD), TextKind.LINE),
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

function limited(text: string, kind: TextKind): string {
  return text.slice(0, textLimits[kind].maximumLength);
}

export function brazilianAmount(text: string): number | null {
  const match = AMOUNT_PATTERN.exec(text.trim());
  if (match == null) {
    return null;
  }
  const [, whole, cents] = match;
  const reais = numberOrNull(whole?.replaceAll('.', ''));
  return reais == null ? null : exactOrNull(reais * CENTS_PER_REAL + numberFrom(cents));
}

function percentage(text: string): number | null {
  const match = DISCOUNT_PATTERN.exec(text.trim());
  if (match == null) {
    return null;
  }
  const [, whole, fraction] = match;
  return (
    numberFrom(whole) * BASIS_POINTS_PER_PERCENT +
    numberFrom((fraction ?? '').padEnd(FRACTION_DIGIT_COUNT, '0'))
  );
}

function area(description: string, pattern: RegExp): number | null {
  const [, value] = pattern.exec(description) ?? [];
  const squareMeters = numberOrNull(value) ?? 0;
  return squareMeters > 0
    ? exactOrNull(Math.round(squareMeters * SQUARE_DECIMETERS_PER_SQUARE_METER))
    : null;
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
  return unit.length >= UNIT_WITH_FLOOR_LENGTH
    ? Math.floor(numberFrom(unit) / UNITS_PER_FLOOR)
    : null;
}

function wholeNumber(description: string, pattern: RegExp): number | null {
  const [, digits] = pattern.exec(description) ?? [];
  return exactOrNull(numberOrNull(digits));
}

export type CaixaList = {
  lots: ReadonlyArray<Lot>;
  problem: ListProblem | null;
  rejectedRows: ReadonlyArray<RejectedRow>;
};

export type RejectedRow = { lineNumber: number; problem: RowProblem };
