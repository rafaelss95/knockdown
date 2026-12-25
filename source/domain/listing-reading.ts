import type { InferOutput } from 'valibot';
import { enum_, number, object, string, union } from 'valibot';
import { SaleType } from '#source/domain/diligence';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { PropertyKind } from '#source/domain/lot';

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
const money = String.raw`R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)`;
const area = String.raw`(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?)\s*m(?:²|2)`;
const kindWords: readonly KindWord[] = [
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
];
const saleTypeWords: readonly SaleTypeWord[] = [
  { pattern: /\bleil[ãa]o\s+extrajudicial\b/iu, saleType: SaleType.EXTRAJUDICIAL },
  { pattern: /\b(?:leil[ãa]o\s+judicial|hasta\s+p[úu]blica)\b/iu, saleType: SaleType.JUDICIAL },
  { pattern: /\bvenda\s+direta\b/iu, saleType: SaleType.DIRECT_SALE },
];
const amountPatterns: readonly AmountPattern[] = [
  {
    field: ListingField.APPRAISAL,
    pattern: new RegExp(String.raw`valor\s+de\s+avalia[çc][ãa]o\s*:?\s*${money}`, 'iu'),
  },
  {
    field: ListingField.PRICE,
    pattern: new RegExp(
      String.raw`(?:lance\s+(?:inicial|m[íi]nimo)|valor\s+m[íi]nimo|pre[çc]o\s+m[íi]nimo|venda\s+direta)\s*:?\s*${money}`,
      'iu',
    ),
  },
];
const areaPatterns: readonly AmountPattern[] = [
  {
    field: ListingField.PRIVATE_AREA,
    pattern: new RegExp(
      String.raw`(?:[áa]rea\s+privativa\s*(?:de\s*)?:?\s*${area}|${area}\s*(?:de\s+)?[áa]rea\s+privativa)`,
      'iu',
    ),
  },
  {
    field: ListingField.TOTAL_AREA,
    pattern: new RegExp(
      String.raw`(?:[áa]rea\s+(?:total|do\s+terreno|de)\s*:?\s*${area}|${area}\s*(?:de\s+)?[áa]rea\s+total)`,
      'iu',
    ),
  },
];
const countPatterns: readonly AmountPattern[] = [
  { field: ListingField.BEDROOMS, pattern: /\b(\d{1,2})\s*(?:quartos?|dormit[óo]rios?)\b/iu },
  { field: ListingField.BATHROOMS, pattern: /\b(\d{1,2})\s*banheiros?\b/iu },
  { field: ListingField.PARKING, pattern: /\b(\d{1,2})\s*vagas?\b/iu },
  { field: ListingField.FLOOR, pattern: /\b(\d{1,2})\s*[º°o]\s*andar\b/iu },
];
const textPatterns: readonly AmountPattern[] = [
  { field: ListingField.ADDRESS, pattern: /\bendere[çc]o\s*:\s*([^\n]+)/iu },
  { field: ListingField.NEIGHBORHOOD, pattern: /\bbairro\s*:\s*([^\n,]+)/iu },
  {
    field: ListingField.RECORD_NUMBER,
    pattern: /\bmatr[íi]cula\s*(?:n[º°o.]*)?\s*:?\s*([\d.]+[^\n]*)/iu,
  },
];
const descriptionPattern = /\bdescri[çc][ãa]o\s*:\s*([^\n]+)/iu;
const cityPattern = /\b[Cc]idade\s*:\s*([A-Za-zÀ-ÿ' ]+?)\s*[/-]\s*([A-Z]{2})\b/u;
const headingCityPattern = /\b([A-ZÀ-Ý][A-ZÀ-Ý' ]{2,})\s*\/\s*([A-Z]{2})\b/u;
const groundFloorPattern = /\bt[ée]rreo\b/iu;

export function listingSuggestions(text: string): ListingSuggestion[] {
  const suggestions: ListingSuggestion[] = [];
  for (const entry of amountPatterns) {
    const match = entry.pattern.exec(text);
    const cents = centsOf(match?.[1] ?? '');
    if (match != null && cents != null) {
      suggestions.push({ field: entry.field, quote: quoteOf(match[0]), value: cents });
    }
  }
  for (const entry of areaPatterns) {
    const match = entry.pattern.exec(text);
    const squareMeters = decimalOf(match?.[1] ?? match?.[2] ?? '');
    if (match != null && squareMeters != null) {
      suggestions.push({
        field: entry.field,
        quote: quoteOf(match[0]),
        value: Math.round(squareMeters * SQUARE_DECIMETERS_PER_SQUARE_METER),
      });
    }
  }
  for (const entry of countPatterns) {
    const match = entry.pattern.exec(text);
    if (match != null) {
      suggestions.push({ field: entry.field, quote: quoteOf(match[0]), value: Number(match[1]) });
    }
  }
  const groundFloor = groundFloorPattern.exec(text);
  if (groundFloor != null && !suggestions.some((entry) => entry.field === ListingField.FLOOR)) {
    suggestions.push({ field: ListingField.FLOOR, quote: quoteOf(groundFloor[0]), value: 0 });
  }
  suggestions.push(...wordSuggestions(text), ...placeSuggestions(text));
  return suggestions;
}

function wordSuggestions(text: string): ListingSuggestion[] {
  const suggestions: ListingSuggestion[] = [];
  const kind = kindWords
    .map((entry) => ({ entry, match: entry.pattern.exec(text) }))
    .filter((found) => found.match != null)
    .toSorted((one, other) => (one.match?.index ?? 0) - (other.match?.index ?? 0))
    .at(0);
  if (kind?.match != null) {
    suggestions.push({
      field: ListingField.KIND,
      quote: quoteOf(kind.match[0]),
      value: kind.entry.kind,
    });
  }
  for (const entry of saleTypeWords) {
    const match = entry.pattern.exec(text);
    if (match != null) {
      suggestions.push({
        field: ListingField.SALE_TYPE,
        quote: quoteOf(match[0]),
        value: entry.saleType,
      });
      break;
    }
  }
  return suggestions;
}

function placeSuggestions(text: string): ListingSuggestion[] {
  const suggestions: ListingSuggestion[] = [];
  for (const entry of textPatterns) {
    const match = entry.pattern.exec(text);
    const value = (match?.[1] ?? '').trim().slice(0, MAXIMUM_TEXT_LENGTH);
    if (match != null && value.length > 0) {
      suggestions.push({ field: entry.field, quote: quoteOf(match[0]), value });
    }
  }
  const description = descriptionPattern.exec(text);
  if (description != null) {
    const [quote, value = ''] = description;
    suggestions.push({
      field: ListingField.DESCRIPTION,
      quote: quoteOf(quote),
      value: value.trim().slice(0, MAXIMUM_DESCRIPTION_LENGTH),
    });
  }
  const city = cityPattern.exec(text) ?? headingCityPattern.exec(text);
  if (city != null) {
    const [quote, name = '', state = ''] = city;
    suggestions.push(
      { field: ListingField.CITY, quote: quoteOf(quote), value: titleCase(name.trim()) },
      { field: ListingField.STATE, quote: quoteOf(quote), value: state },
    );
  }
  return suggestions;
}

function centsOf(text: string): number | null {
  const amount = decimalOf(text);
  return amount == null ? null : Math.round(amount * CENTS_PER_REAL);
}

function decimalOf(text: string): number | null {
  if (text.length === 0) {
    return null;
  }
  const amount = Number(text.replaceAll('.', '').replace(',', '.'));
  return Number.isFinite(amount) ? amount : null;
}

function quoteOf(text: string): string {
  const quote = text.replaceAll(/\s+/gu, ' ').trim();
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

type AmountPattern = { field: ListingField; pattern: RegExp };

type KindWord = { kind: PropertyKind; pattern: RegExp };

type SaleTypeWord = { pattern: RegExp; saleType: SaleType };

export type ListingSuggestion = InferOutput<typeof listingSuggestionSchema>;
