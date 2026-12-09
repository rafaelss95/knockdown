import type { Lot } from "#source/domain/lot.ts";
import {
  CaixaColumn,
  descriptionPatterns,
  kindFromDescription,
  saleTypeFromText,
} from "#source/adapters/caixa/caixa-format.ts";
import { LotSource, normalizedPlaceName } from "#source/domain/lot.ts";

const CENTS_PER_REAL = 100;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const BASIS_POINTS_PER_PERCENT = 100;
const SEPARATOR = ";";
const FRACTION_DIGIT_COUNT = 2;
const requiredColumns = Object.values(CaixaColumn);

export enum ListProblem {
  MISSING_HEADER = "missing-header",
}

export function decodeListFile(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return Array.from(bytes, (byte) => String.fromCodePoint(byte)).join("");
  }
}

export function readCaixaList(text: string): CaixaList {
  const lines = text.split(/\r?\n/u);
  const headerIndex = lines.findIndex((line) => isHeader(line));
  if (headerIndex === -1) {
    return { lots: [], problem: ListProblem.MISSING_HEADER, rejectedLines: [] };
  }
  const header = cells(lines[headerIndex] ?? "").map((cell) =>
    normalizedPlaceName(cell)
      .replaceAll(/[^a-z ]/gu, "")
      .trim(),
  );
  const columnIndexes = new Map(header.map((name, index) => [name, index]));
  const lots: Lot[] = [];
  const rejectedLines: number[] = [];
  for (const [index, line] of lines.entries()) {
    if (index <= headerIndex || line.trim().length === 0) {
      continue;
    }
    const lot = lotFrom(cells(line), columnIndexes);
    if (lot == null) {
      rejectedLines.push(index + 1);
      continue;
    }
    lots.push(lot);
  }
  return { lots, problem: null, rejectedLines };
}

function isHeader(line: string): boolean {
  const names = cells(line).map((cell) =>
    normalizedPlaceName(cell)
      .replaceAll(/[^a-z ]/gu, "")
      .trim(),
  );
  return requiredColumns.every((column) => names.includes(column));
}

function cells(line: string): string[] {
  return line.split(SEPARATOR).map((cell) => cell.trim());
}

function lotFrom(row: readonly string[], columns: ReadonlyMap<string, number>): Lot | null {
  const read = (column: CaixaColumn): string => row[columns.get(column) ?? -1] ?? "";
  const identifier = read(CaixaColumn.IDENTIFIER).replaceAll(/\D/gu, "");
  const state = read(CaixaColumn.STATE).toUpperCase();
  if (identifier.length === 0 || !/^[A-Z]{2}$/u.test(state)) {
    return null;
  }
  const description = read(CaixaColumn.DESCRIPTION);
  const normalizedDescription = normalizedPlaceName(description);
  const city = read(CaixaColumn.CITY);
  return {
    address: read(CaixaColumn.ADDRESS),
    appraisalValueInCents: brazilianAmount(read(CaixaColumn.APPRAISAL)),
    bedroomCount: wholeNumber(normalizedDescription, descriptionPatterns.bedrooms),
    city: city.length === 0 ? null : city,
    description,
    discountInBasisPoints: percentage(read(CaixaColumn.DISCOUNT)),
    district: read(CaixaColumn.DISTRICT),
    kind: kindFromDescription(normalizedDescription),
    link: read(CaixaColumn.LINK),
    parkingSpaceCount: wholeNumber(normalizedDescription, descriptionPatterns.parking),
    priceInCents: brazilianAmount(read(CaixaColumn.PRICE)),
    privateAreaInSquareDecimeters: area(normalizedDescription, descriptionPatterns.privateArea),
    saleType: saleTypeFromText(normalizedPlaceName(read(CaixaColumn.SALE_TYPE))),
    source: LotSource.CAIXA,
    sourceIdentifier: identifier,
    state,
    totalAreaInSquareDecimeters: area(normalizedDescription, descriptionPatterns.totalArea),
  };
}

export function brazilianAmount(text: string): number | null {
  const match = /^(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})$/u.exec(text.trim());
  if (match == null) {
    return null;
  }
  const [, whole, cents] = match;
  return Number((whole ?? "").replaceAll(".", "")) * CENTS_PER_REAL + Number(cents);
}

function percentage(text: string): number | null {
  const match = /^(\d{1,3})(?:[.,](\d{1,2}))?$/u.exec(text.trim());
  if (match == null) {
    return null;
  }
  const [, whole, fraction] = match;
  return (
    Number(whole) * BASIS_POINTS_PER_PERCENT +
    Number((fraction ?? "").padEnd(FRACTION_DIGIT_COUNT, "0"))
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

function wholeNumber(description: string, pattern: RegExp): number | null {
  const digits = pattern.exec(description)?.[1] ?? null;
  return digits == null ? null : Number(digits);
}

export type CaixaList = {
  lots: readonly Lot[];
  problem: ListProblem | null;
  rejectedLines: readonly number[];
};
