import type { InferOutput } from 'valibot';
import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import { enum_, number, object, string, union } from 'valibot';
import { SaleType } from '#source/domain/diligence';
import { exactOrNull } from '#source/domain/exact-number';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { PropertyKind } from '#source/domain/lot';

const SPACE_PATTERN = /\s+/gu;

export enum ListingField {
  ADDRESS = 'address',
  APPRAISAL = 'appraisal',
  BATHROOMS = 'bathrooms',
  BEDROOMS = 'bedrooms',
  CITY = 'city',
  DESCRIPTION = 'description',
  FLOOR = 'floor',
  KIND = 'kind',
  NEIGHBORHOOD = 'neighborhood',
  PARKING = 'parking',
  PRICE = 'price',
  PRIVATE_AREA = 'private-area',
  RECORD_NUMBER = 'record-number',
  SALE_TYPE = 'sale-type',
  STATE = 'state',
  TOTAL_AREA = 'total-area',
}

export enum ListingReadingResultStatus {
  EMPTY = 'empty',
  FAILED = 'failed',
  READ = 'read',
}

const CENTS_PER_REAL = 100;
const SHORT_WORD_LENGTH = 2;
const SQUARE_DECIMETERS_PER_SQUARE_METER = 100;
const MAXIMUM_QUOTE_LENGTH = 60;
const MAXIMUM_TEXT_LENGTH = textLimits[TextKind.LINE].maximumLength;
const MAXIMUM_DESCRIPTION_LENGTH = textLimits[TextKind.DESCRIPTION].maximumLength;
const MONEY = String.raw`R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)`;
const AREA = String.raw`(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?)\s*m(?:²|2)`;
const kindWords = [
  { kind: PropertyKind.APARTMENT, pattern: /\bapartamento\b/iu },
  { kind: PropertyKind.HOUSE, pattern: /\bcasa\b/iu },
  { kind: PropertyKind.RURAL, pattern: /\b(?:im[óo]vel\s+rural|ch[áa]cara|s[íi]tio|fazenda)\b/iu },
  { kind: PropertyKind.LAND, pattern: /\b(?:terreno|gleba|lote\s+n[º°o.]?\s*\d)/iu },
  { kind: PropertyKind.COMMERCIAL, pattern: /\b(?:sala\s+comercial|loja|galp[ãa]o|pr[ée]dio)\b/iu },
  {
    kind: PropertyKind.PARKING_SPACE,
    pattern:
      /\b(?:vaga\s+(?:de\s+)?garagem|box\s+(?:de\s+)?garagem|vaga\s+de\s+estacionamento)\b/iu,
  },
] as const satisfies ReadonlyArray<KindWord>;
const saleTypeWords = [
  { pattern: /\bleil[ãa]o\s+extrajudicial\b/iu, saleType: SaleType.EXTRAJUDICIAL },
  { pattern: /\b(?:leil[ãa]o\s+judicial|hasta\s+p[úu]blica)\b/iu, saleType: SaleType.JUDICIAL },
  { pattern: /\bvenda\s+direta\b/iu, saleType: SaleType.DIRECT_SALE },
] as const satisfies ReadonlyArray<SaleTypeWord>;
const amountPatterns = [
  {
    field: ListingField.APPRAISAL,
    pattern: new RegExp(String.raw`valor\s+de\s+avalia[çc][ãa]o\s*:?\s*${MONEY}`, 'iu'),
  },
  {
    field: ListingField.PRICE,
    pattern: new RegExp(
      String.raw`(?:lance\s+(?:inicial|m[íi]nimo)|valor\s+m[íi]nimo|pre[çc]o\s+m[íi]nimo|venda\s+direta)\s*:?\s*${MONEY}`,
      'iu',
    ),
  },
] as const satisfies ReadonlyArray<FieldPattern>;
const areaPatterns = [
  {
    field: ListingField.PRIVATE_AREA,
    pattern: new RegExp(
      String.raw`(?:[áa]rea\s+privativa\s*(?:de\s*)?:?\s*${AREA}|${AREA}\s*(?:de\s+)?[áa]rea\s+privativa)`,
      'iu',
    ),
  },
  {
    field: ListingField.TOTAL_AREA,
    pattern: new RegExp(
      String.raw`(?:[áa]rea\s+(?:total|do\s+terreno|de)\s*:?\s*${AREA}|${AREA}\s*(?:de\s+)?[áa]rea\s+total)`,
      'iu',
    ),
  },
] as const satisfies ReadonlyArray<FieldPattern>;
const countPatterns = [
  { field: ListingField.BEDROOMS, pattern: /\b(\d{1,2})\s*(?:quartos?|dormit[óo]rios?)\b/iu },
  { field: ListingField.BATHROOMS, pattern: /\b(\d{1,2})\s*banheiros?\b/iu },
  { field: ListingField.PARKING, pattern: /\b(\d{1,2})\s*vagas?\b/iu },
  { field: ListingField.FLOOR, pattern: /\b(\d{1,2})\s*[º°o]\s*andar\b/iu },
] as const satisfies ReadonlyArray<FieldPattern>;
const textPatterns = [
  { field: ListingField.ADDRESS, pattern: /\bendere[çc]o\s*:\s*([^\n]+)/iu },
  { field: ListingField.NEIGHBORHOOD, pattern: /\bbairro\s*:\s*([^\n,]+)/iu },
  {
    field: ListingField.RECORD_NUMBER,
    pattern: /\bmatr[íi]cula\s*(?:n[º°o.]*)?\s*:?\s*([\d.]+[^\n]*)/iu,
  },
] as const satisfies ReadonlyArray<FieldPattern>;
const descriptionPatterns = [
  { field: ListingField.DESCRIPTION, pattern: /\bdescri[çc][ãa]o\s*:\s*([^\n]+)/iu },
] as const satisfies ReadonlyArray<FieldPattern>;
const CITY_PATTERN = /\b[Cc]idade\s*:\s*([A-Za-zÀ-ÿ' ]+?)\s*[/-]\s*([A-Z]{2})\b/u;
const HEADING_CITY_PATTERN = /\b([A-ZÀ-Ý][A-ZÀ-Ý' ]{2,})\s*\/\s*([A-Z]{2})\b/u;
const groundFloorPatterns = [
  { field: ListingField.FLOOR, pattern: /\bt[ée]rreo\b/iu },
] as const satisfies ReadonlyArray<FieldPattern>;

export function listingSuggestions(text: string): ReadonlyArray<ListingSuggestion> {
  const amounts = [
    patternSuggestions(amountPatterns, text, centsOf),
    patternSuggestions(areaPatterns, text, squareDecimetersOf),
    patternSuggestions(countPatterns, text, numberOrNull),
  ].flat();
  const hasFloor = amounts.some((entry) => entry.field === ListingField.FLOOR);
  return [
    amounts,
    hasFloor ? [] : patternSuggestions(groundFloorPatterns, text, () => 0),
    kindSuggestions(text),
    saleTypeSuggestions(text),
    patternSuggestions(textPatterns, text, lineOf),
    patternSuggestions(descriptionPatterns, text, descriptionOf),
    citySuggestions(text),
  ].flat();
}

function patternSuggestions(
  patterns: ReadonlyArray<FieldPattern>,
  text: string,
  valueOf: (captured: string) => number | string | null,
): ReadonlyArray<ListingSuggestion> {
  const suggestions: ListingSuggestion[] = [];
  for (const { field, pattern } of patterns) {
    const match = pattern.exec(text);
    if (match == null) {
      continue;
    }
    const [quote, ...groups] = match;
    const value = valueOf(capturedIn(groups));
    if (value == null) {
      continue;
    }
    suggestions.push({ field, quote: quoteOf(quote), value });
  }
  return suggestions;
}

function capturedIn(groups: ReadonlyArray<string | undefined>): string {
  return groups.find((group) => group != null) ?? '';
}

function kindSuggestions(text: string): ReadonlyArray<ListingSuggestion> {
  const found: FoundWord[] = [];
  for (const { kind, pattern } of kindWords) {
    const match = pattern.exec(text);
    if (match == null) {
      continue;
    }
    const [quote] = match;
    found.push({ index: match.index, quote, value: kind });
  }
  return firstWord(
    ListingField.KIND,
    found.toSorted((one, other) => one.index - other.index),
  );
}

function saleTypeSuggestions(text: string): ReadonlyArray<ListingSuggestion> {
  const found: FoundWord[] = [];
  for (const { pattern, saleType } of saleTypeWords) {
    const match = pattern.exec(text);
    if (match == null) {
      continue;
    }
    const [quote] = match;
    found.push({ index: match.index, quote, value: saleType });
  }
  return firstWord(ListingField.SALE_TYPE, found);
}

function firstWord(
  field: ListingField,
  found: ReadonlyArray<FoundWord>,
): ReadonlyArray<ListingSuggestion> {
  const [first] = found;
  return first == null ? [] : [{ field, quote: quoteOf(first.quote), value: first.value }];
}

function citySuggestions(text: string): ReadonlyArray<ListingSuggestion> {
  const city = CITY_PATTERN.exec(text) ?? HEADING_CITY_PATTERN.exec(text);
  if (city == null) {
    return [];
  }
  const [quote, name = '', state = ''] = city;
  return [
    { field: ListingField.CITY, quote: quoteOf(quote), value: titleCase(name.trim()) },
    { field: ListingField.STATE, quote: quoteOf(quote), value: state },
  ];
}

function lineOf(text: string): string | null {
  const line = text.trim().slice(0, MAXIMUM_TEXT_LENGTH);
  return line.length === 0 ? null : line;
}

function descriptionOf(text: string): string {
  return text.trim().slice(0, MAXIMUM_DESCRIPTION_LENGTH);
}

function squareDecimetersOf(text: string): number | null {
  const squareMeters = decimalOf(text);
  return squareMeters == null
    ? null
    : exactOrNull(Math.round(squareMeters * SQUARE_DECIMETERS_PER_SQUARE_METER));
}

function centsOf(text: string): number | null {
  const amount = decimalOf(text);
  return amount == null ? null : exactOrNull(Math.round(amount * CENTS_PER_REAL));
}

function decimalOf(text: string): number | null {
  return numberOrNull(text.replaceAll('.', '').replace(',', '.'));
}

function quoteOf(text: string): string {
  const quote = text.replaceAll(SPACE_PATTERN, ' ').trim();
  return quote.length <= MAXIMUM_QUOTE_LENGTH
    ? quote
    : `${quote.slice(0, MAXIMUM_QUOTE_LENGTH - 1).trimEnd()}…`;
}

function titleCase(text: string): string {
  return text
    .toLowerCase()
    .split(' ')
    .map((word) =>
      word.length <= SHORT_WORD_LENGTH ? word : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ');
}

export const listingSuggestionSchema = object({
  field: enum_(ListingField),
  quote: string(),
  value: union([string(), number()]),
});

type FieldPattern = { field: ListingField; pattern: RegExp };

type FoundWord = { index: number; quote: string; value: PropertyKind | SaleType };

type KindWord = { kind: PropertyKind; pattern: RegExp };

export type ListingSuggestion = InferOutput<typeof listingSuggestionSchema>;

type SaleTypeWord = { pattern: RegExp; saleType: SaleType };
