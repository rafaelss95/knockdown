import { CostGroup, CostLineKind, CostTiming } from '#source/domain/cost-line';

export enum TemplateItem {
  AUCTIONEER_COMMISSION = 'auctioneer-commission',
  BROKERAGE = 'brokerage',
  CONDOMINIUM_FEE = 'condominium-fee',
  DEED_AND_REGISTRATION = 'deed-and-registration',
  DOCUMENTS = 'documents',
  EVICTION = 'eviction',
  EVICTION_FEES = 'eviction-fees',
  INCOME_TAX = 'income-tax',
  LEGAL_ADVISORY = 'legal-advisory',
  MUNICIPAL_PROPERTY_TAX = 'municipal-property-tax',
  PROPERTY_TRANSFER_TAX = 'property-transfer-tax',
  RENOVATION = 'renovation',
}

const BASIS_POINTS_PER_PERCENT = 100;
const assumptionSourceText = 'Premissas do grupo';
const defaultSourceText = 'Padrão do sistema, ajuste nas premissas do grupo';
const debtLineLabel = 'Dívidas que o comprador paga';
const contractLineLabel = 'Saldo do contrato (leilão de direitos)';
const contractLineSource = 'Leitura da matrícula e do edital';
const debtLineSource = 'Dívidas registradas';
const templateLines: readonly TemplateLine[] = [
  {
    group: CostGroup.ACQUISITION,
    item: TemplateItem.AUCTIONEER_COMMISSION,
    kind: CostLineKind.PERCENTAGE_OF_BID,
    label: 'Comissão do leiloeiro',
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.ACQUISITION,
    item: TemplateItem.PROPERTY_TRANSFER_TAX,
    kind: CostLineKind.PERCENTAGE_OF_BID,
    label: 'ITBI',
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.ACQUISITION,
    item: TemplateItem.DEED_AND_REGISTRATION,
    kind: CostLineKind.FIXED,
    label: 'Escritura e registro',
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.ACQUISITION,
    item: TemplateItem.LEGAL_ADVISORY,
    kind: CostLineKind.PERCENTAGE_OF_BID,
    label: 'Assessoria jurídica',
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.ACQUISITION,
    item: TemplateItem.DOCUMENTS,
    kind: CostLineKind.FIXED,
    label: 'Certidões e documentos',
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.RENOVATION,
    item: TemplateItem.RENOVATION,
    kind: CostLineKind.FIXED,
    label: 'Reforma',
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.CARRYING,
    item: TemplateItem.CONDOMINIUM_FEE,
    kind: CostLineKind.MONTHLY,
    label: 'Condomínio',
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.CARRYING,
    item: TemplateItem.MUNICIPAL_PROPERTY_TAX,
    kind: CostLineKind.MONTHLY,
    label: 'IPTU',
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.CARRYING,
    item: TemplateItem.EVICTION,
    kind: CostLineKind.FIXED,
    label: 'Desocupação (acordo ou advogado)',
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.CARRYING,
    item: TemplateItem.EVICTION_FEES,
    kind: CostLineKind.FIXED,
    label: 'Custas e notificações da desocupação',
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.EXIT,
    item: TemplateItem.BROKERAGE,
    kind: CostLineKind.PERCENTAGE_OF_SALE,
    label: 'Corretagem',
    timing: CostTiming.AT_SALE,
  },
  {
    group: CostGroup.TAX,
    item: TemplateItem.INCOME_TAX,
    kind: CostLineKind.INCOME_TAX,
    label: 'Imposto de renda sobre o ganho',
    timing: CostTiming.AT_SALE,
  },
];

export function costTemplate(): readonly TemplateLine[] {
  return templateLines;
}

export function assumptionSource(): string {
  return assumptionSourceText;
}

export function defaultSource(): string {
  return defaultSourceText;
}

export function comparablesSource(count: number, discountInBasisPoints: number): string {
  return `Mediana de ${String(count)} anúncios comparáveis por m², menos ${String(discountInBasisPoints / BASIS_POINTS_PER_PERCENT)}% de negociação`;
}

export function contractLineText(): DebtLineText {
  return { label: contractLineLabel, source: contractLineSource };
}

export function debtLineText(): DebtLineText {
  return { label: debtLineLabel, source: debtLineSource };
}

type DebtLineText = { readonly label: string; readonly source: string };

type TemplateLine = {
  readonly group: CostGroup;
  readonly item: TemplateItem;
  readonly kind: CostLineKind;
  readonly label: string;
  readonly timing: CostTiming;
};
