import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';

const WORD_GAP_PATTERN = /[\s,]/u;

export enum CaixaColumn {
  ADDRESS = 'endereco',
  APPRAISAL = 'valor de avaliacao',
  CITY = 'cidade',
  DESCRIPTION = 'descricao',
  DISCOUNT = 'desconto',
  IDENTIFIER = 'n do imovel',
  LINK = 'link de acesso',
  NEIGHBORHOOD = 'bairro',
  PRICE = 'preco',
  SALE_TYPE = 'modalidade de venda',
  STATE = 'uf',
}

const LIST_URL_PREFIX = 'https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_';
const PHOTO_URL_PREFIX = 'https://venda-imoveis.caixa.gov.br/fotos/F';
const PHOTO_URL_SUFFIX = '21.jpg';

export function caixaPhotoUrl(identifier: string): string {
  return `${PHOTO_URL_PREFIX}${identifier}${PHOTO_URL_SUFFIX}`;
}

export function caixaListUrl(state: string): string {
  return `${LIST_URL_PREFIX}${state}.csv`;
}

const kindWords = [
  { kind: PropertyKind.APARTMENT, word: 'apartamento' },
  { kind: PropertyKind.HOUSE, word: 'casa' },
  { kind: PropertyKind.LAND, word: 'terreno' },
  { kind: PropertyKind.LAND, word: 'gleba' },
  { kind: PropertyKind.COMMERCIAL, word: 'loja' },
  { kind: PropertyKind.COMMERCIAL, word: 'sala' },
  { kind: PropertyKind.COMMERCIAL, word: 'predio' },
  { kind: PropertyKind.COMMERCIAL, word: 'galpao' },
  { kind: PropertyKind.PARKING_SPACE, word: 'vaga' },
  { kind: PropertyKind.PARKING_SPACE, word: 'box' },
  { kind: PropertyKind.PARKING_SPACE, word: 'garagem' },
  { kind: PropertyKind.RURAL, word: 'chacara' },
  { kind: PropertyKind.RURAL, word: 'sitio' },
  { kind: PropertyKind.RURAL, word: 'fazenda' },
] as const satisfies ReadonlyArray<KindWord>;
const RURAL_PATTERN = /\brural\b/u;
const saleTypeWords = [
  { saleType: SaleType.OPEN_BIDDING, word: 'licitacao' },
  { saleType: SaleType.EXTRAJUDICIAL, word: 'leilao' },
  { saleType: SaleType.DIRECT_SALE, word: 'venda' },
] as const satisfies ReadonlyArray<SaleTypeWord>;
export const addressPatterns = {
  apartment: /\bapto?\.?\s*(\d{1,4})\b/u,
  groundFloor: /\bterreo\b/u,
} as const;
export const descriptionPatterns = {
  bathrooms: /(\d+) wc\b/u,
  bedrooms: /(\d+) qto\(s\)/u,
  landArea: /([\d.]+) de area do terreno/u,
  parking: /(\d+) vaga\(s\)/u,
  privateArea: /([\d.]+) de area privativa/u,
  totalArea: /([\d.]+) de area total/u,
} as const;

export function kindFromDescription(normalizedDescription: string): PropertyKind {
  const [firstWord] = normalizedDescription.split(WORD_GAP_PATTERN);
  const found = kindWords.find((entry) => entry.word === firstWord)?.kind ?? null;
  if (found != null) {
    return found;
  }
  return RURAL_PATTERN.test(normalizedDescription) ? PropertyKind.RURAL : PropertyKind.UNIDENTIFIED;
}

export function saleTypeFromText(normalizedText: string): SaleType | null {
  return saleTypeWords.find((entry) => normalizedText.includes(entry.word))?.saleType ?? null;
}

type KindWord = { kind: PropertyKind; word: string };

type SaleTypeWord = { saleType: SaleType; word: string };
