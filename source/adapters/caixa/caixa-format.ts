import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';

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

const listUrlPrefix = 'https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_';
const photoUrlPrefix = 'https://venda-imoveis.caixa.gov.br/fotos/F';
const photoUrlSuffix = '21.jpg';

export function caixaPhotoUrl(identifier: string): string {
  return `${photoUrlPrefix}${identifier}${photoUrlSuffix}`;
}

export function caixaListUrl(state: string): string {
  return `${listUrlPrefix}${state}.csv`;
}

export const caixaHeadings = [
  'N° do imóvel',
  'UF',
  'Cidade',
  'Bairro',
  'Endereço',
  'Preço',
  'Valor de avaliação',
  'Desconto',
  'Descrição',
  'Modalidade de venda',
  'Link de acesso',
] as const;

const kindWords: readonly KindWord[] = [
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
];
const ruralPattern = /\brural\b/u;
const saleTypeWords: readonly SaleTypeWord[] = [
  { saleType: SaleType.OPEN_BIDDING, word: 'licitacao' },
  { saleType: SaleType.EXTRAJUDICIAL, word: 'leilao' },
  { saleType: SaleType.DIRECT_SALE, word: 'venda' },
];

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
  const [firstWord] = normalizedDescription.split(/[\s,]/u);
  const found = kindWords.find((entry) => entry.word === firstWord)?.kind ?? null;
  if (found != null) {
    return found;
  }
  return ruralPattern.test(normalizedDescription) ? PropertyKind.RURAL : PropertyKind.UNIDENTIFIED;
}

export function saleTypeFromText(normalizedText: string): SaleType | null {
  return saleTypeWords.find((entry) => normalizedText.includes(entry.word))?.saleType ?? null;
}

type KindWord = { readonly kind: PropertyKind; readonly word: string };

type SaleTypeWord = { readonly saleType: SaleType; readonly word: string };
