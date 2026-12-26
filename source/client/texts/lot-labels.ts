import type { ReviewSubject } from '#source/domain/review';
import type { MissingInput } from '#source/domain/scenario';
import { copy } from '#source/client/copy';
import { enumValue } from '#source/client/enums';
import { countedText, groupedNumber } from '#source/client/texts/counted-text';
import { screenCopy } from '#source/client/texts/screen-copy';
import { LinkKind } from '#source/contract/shared';
import {
  AfterAuctionStep,
  CERTIFICATE_MAXIMUM_DAY_COUNT,
  CERTIFICATE_MINIMUM_DAY_COUNT,
  ResaleDocument,
} from '#source/domain/after-auction';
import { ComparableReach } from '#source/domain/comparable';
import { CostGroup, CostLineKind, CostTiming } from '#source/domain/cost-line';
import {
  DebtKind,
  DebtLikelihood,
  DebtPayer,
  DebtPeriod,
  DebtPaymentStatus,
} from '#source/domain/debt';
import { ChecklistItem, ChecklistAnswerStatus, SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { ListingField } from '#source/domain/listing-reading';
import { LotField, PropertyKind } from '#source/domain/lot';
import { RiskLevel } from '#source/domain/record-reading';
import { DealAssumption, Profession } from '#source/domain/review';
import { Acceptance, Occupancy, SaleTermsPart } from '#source/domain/sale-terms';
import { ScenarioInput } from '#source/domain/scenario';
import { ScenarioCase } from '#source/domain/scenario-cases';

const acceptanceLabels: Readonly<Record<Acceptance, string>> = {
  [Acceptance.ACCEPTED]: 'Aceito neste lote',
  [Acceptance.PENDING]: 'Não confirmado',
  [Acceptance.REFUSED]: 'Não aceito neste lote',
};

export function acceptanceLabel(acceptance: Acceptance): string {
  return acceptanceLabels[acceptance];
}

const checklistLabels: Readonly<Record<ChecklistItem, string>> = {
  [ChecklistItem.APPEAL_RISK]: 'Recursos pendentes contra a venda',
  [ChecklistItem.AREA_AND_REGULARIZATION]: 'Área e regularização da construção',
  [ChecklistItem.ASSETS_INCLUDED]: 'Bens incluídos na unidade',
  [ChecklistItem.AUCTION_NOTICE]: 'Edital lido',
  [ChecklistItem.AUCTION_STAGES]: 'Datas da primeira e da segunda praça',
  [ChecklistItem.COMMISSION]: 'Comissão do leiloeiro',
  [ChecklistItem.CONDOMINIUM_DEBTS]: 'Dívidas de condomínio',
  [ChecklistItem.COURT_APPROVAL]: 'Homologação judicial da venda',
  [ChecklistItem.COURT_CASE]: 'Número e andamento do processo',
  [ChecklistItem.DEBT_RESPONSIBILITY]: 'Quem paga as dívidas segundo o edital',
  [ChecklistItem.DEPOSIT_RULES]: 'Regras da caução',
  [ChecklistItem.EVICTION_STEPS]: 'Etapas e custos da desocupação',
  [ChecklistItem.FINANCING]: 'Aceite de financiamento e FGTS neste lote',
  [ChecklistItem.FORMER_OWNER_PREFERENCE]: 'Direito de preferência do antigo dono',
  [ChecklistItem.LIENS]: 'Ônus na matrícula',
  [ChecklistItem.MUNICIPAL_PROPERTY_TAX]: 'Dívida de IPTU',
  [ChecklistItem.OCCUPANCY]: 'Ocupação',
  [ChecklistItem.PAYMENT_RULES]: 'Regras de pagamento',
  [ChecklistItem.POSSESSION_ORDER]: 'Ordem de imissão na posse',
  [ChecklistItem.PROPERTY_RECORD]: 'Matrícula atualizada',
  [ChecklistItem.PROPOSAL_RULES]: 'Regras da proposta',
  [ChecklistItem.REGISTRATION_COSTS]: 'Custos de ITBI, escritura e registro',
  [ChecklistItem.SUCCESSION_RISK]: 'Risco de herdar as dívidas da empresa',
};

export function checklistLabel(item: ChecklistItem): string {
  return checklistLabels[item];
}

const checklistAnswerStatusLabels: Readonly<Record<ChecklistAnswerStatus, string>> = {
  [ChecklistAnswerStatus.CLEAR]: 'Sem problema',
  [ChecklistAnswerStatus.CONCERN]: 'Com problema',
  [ChecklistAnswerStatus.OPEN]: 'Em aberto',
};

export function checklistAnswerStatusLabel(answerStatus: ChecklistAnswerStatus): string {
  return checklistAnswerStatusLabels[answerStatus];
}

const costGroupLabels: Readonly<Record<CostGroup, string>> = {
  [CostGroup.ACQUISITION]: 'Aquisição',
  [CostGroup.CARRYING]: 'Manutenção',
  [CostGroup.EXIT]: 'Saída',
  [CostGroup.REGULARIZATION]: 'Regularização e posse',
  [CostGroup.RENOVATION]: 'Reforma',
  [CostGroup.TAX]: 'Imposto',
};

export function costGroupLabel(group: CostGroup): string {
  return costGroupLabels[group];
}

const costKindLabels: Readonly<Record<CostLineKind, string>> = {
  [CostLineKind.AGGREGATE]: 'Agregado a detalhar',
  [CostLineKind.FIXED]: 'Fixo',
  [CostLineKind.INCOME_TAX]: 'Alíquota de IR sobre o ganho',
  [CostLineKind.MONTHLY]: 'Mensal',
  [CostLineKind.PERCENTAGE_OF_BID]: 'Percentual do lance',
  [CostLineKind.PERCENTAGE_OF_SALE]: 'Percentual do preço de venda',
};

export function costKindLabel(kind: CostLineKind): string {
  return costKindLabels[kind];
}

const debtKindLabels: Readonly<Record<DebtKind, string>> = {
  [DebtKind.CONDOMINIUM]: 'Condomínio',
  [DebtKind.CONSTRUCTION_SOCIAL_SECURITY]: 'INSS de obra',
  [DebtKind.FIRE_SAFETY_FEE]: 'Taxa de bombeiros',
  [DebtKind.LAUDEMIUM]: 'Foro e laudêmio',
  [DebtKind.MUNICIPAL_PROPERTY_TAX]: 'IPTU',
  [DebtKind.OTHER]: 'Outra',
};

export function debtKindLabel(kind: DebtKind): string {
  return debtKindLabels[kind];
}

const debtPayerLabels: Readonly<Record<DebtPayer, string>> = {
  [DebtPayer.BUYER]: 'O comprador',
  [DebtPayer.SALE_PROCEEDS]: 'O preço da venda',
  [DebtPayer.SELLER]: 'O vendedor',
};

export function debtPayerLabel(payer: DebtPayer): string {
  return debtPayerLabels[payer];
}

const debtPeriodLabels: Readonly<Record<DebtPeriod, string>> = {
  [DebtPeriod.ACQUISITION_YEAR]: 'Do ano da aquisição',
  [DebtPeriod.AFTER_ACQUISITION]: 'Dos anos depois da aquisição',
  [DebtPeriod.BEFORE_ACQUISITION]: 'Dos anos antes da aquisição',
  [DebtPeriod.WITHOUT_YEAR]: 'Sem ano',
};

export function debtPeriodLabel(period: DebtPeriod): string {
  return debtPeriodLabels[period];
}

const debtPaymentStatusLabels: Readonly<Record<DebtPaymentStatus, string>> = {
  [DebtPaymentStatus.ACTIVE_DEBT]: 'Em dívida ativa',
  [DebtPaymentStatus.INSTALLMENTS]: 'Parcelada',
  [DebtPaymentStatus.OPEN]: 'Em aberto',
};

export function debtPaymentStatusLabel(paymentStatus: DebtPaymentStatus): string {
  return debtPaymentStatusLabels[paymentStatus];
}

const evidenceLabels: Readonly<Record<EvidenceClass, string>> = {
  [EvidenceClass.CONFIRMED]: 'Confirmado',
  [EvidenceClass.HYPOTHESIS]: 'Hipótese',
  [EvidenceClass.MISSING]: 'Faltando',
  [EvidenceClass.REPORTED]: 'Informado',
};

export function evidenceLabel(evidenceClass: EvidenceClass): string {
  return evidenceLabels[evidenceClass];
}

const linkKindLabels: Readonly<Record<LinkKind, string>> = {
  [LinkKind.NOTICE]: 'Edital',
  [LinkKind.PROPERTY_RECORD]: 'Matrícula',
  [LinkKind.SOURCE]: 'Link da fonte',
};

export function linkKindLabel(kind: LinkKind): string {
  return linkKindLabels[kind];
}

const lotFieldLabels: Readonly<Record<LotField, string>> = {
  [LotField.APPRAISAL_VALUE]: 'Valor de avaliação',
  [LotField.BATHROOMS]: 'Banheiros',
  [LotField.DISCOUNT]: 'Desconto',
  [LotField.ELEVATOR]: 'Elevador',
  [LotField.FLOOR]: 'Andar',
  [LotField.PRICE]: 'Preço',
  [LotField.PRIVATE_AREA]: 'Área privativa',
  [LotField.SALE_TYPE]: 'Modalidade de venda',
  [LotField.TOTAL_AREA]: 'Área total',
};

export function lotFieldLabel(field: LotField): string {
  return lotFieldLabels[field];
}

const listingFieldLabels: Readonly<Record<ListingField, string>> = {
  [ListingField.ADDRESS]: screenCopy.address.street,
  [ListingField.APPRAISAL]: copy.lot.appraisal,
  [ListingField.BATHROOMS]: screenCopy.filter.bathrooms,
  [ListingField.BEDROOMS]: screenCopy.filter.bedrooms,
  [ListingField.CITY]: screenCopy.address.city,
  [ListingField.DESCRIPTION]: copy.common.description,
  [ListingField.FLOOR]: screenCopy.property.floor,
  [ListingField.KIND]: screenCopy.property.kind,
  [ListingField.NEIGHBORHOOD]: screenCopy.address.neighborhood,
  [ListingField.PARKING]: screenCopy.property.garage,
  [ListingField.PRICE]: screenCopy.auction.firstStagePrice,
  [ListingField.PRIVATE_AREA]: screenCopy.property.privateArea,
  [ListingField.RECORD_NUMBER]: screenCopy.reading.recordNumberLabel,
  [ListingField.SALE_TYPE]: screenCopy.saleTerms.type,
  [ListingField.STATE]: screenCopy.address.state,
  [ListingField.TOTAL_AREA]: screenCopy.property.totalArea,
};

export function listingFieldLabel(field: ListingField): string {
  return listingFieldLabels[field];
}

export function missingInputLabel(missing: MissingInput): string {
  switch (missing.input) {
    case ScenarioInput.COST_LINE:
      return missing.label;
    case ScenarioInput.MONTHS_TO_SALE:
      return screenCopy.scenario.monthsToSale;
    case ScenarioInput.SALE_PRICE:
      return copy.lot.salePrice;
  }
}

const occupancyLabels: Readonly<Record<Occupancy, string>> = {
  [Occupancy.OCCUPIED]: 'Ocupado',
  [Occupancy.UNKNOWN]: 'Não declarado',
  [Occupancy.VACANT]: 'Desocupado',
};

export function occupancyLabel(occupancy: Occupancy): string {
  return occupancyLabels[occupancy];
}

const professionLabels: Readonly<Record<Profession, string>> = {
  [Profession.ACCOUNTANT]: 'Contador',
  [Profession.ENGINEER]: 'Engenheiro',
  [Profession.LAWYER]: 'Advogado',
};

export function professionLabel(profession: Profession): string {
  return professionLabels[profession];
}

const propertyKindLabels: Readonly<Record<PropertyKind, string>> = {
  [PropertyKind.APARTMENT]: 'Apartamento',
  [PropertyKind.COMMERCIAL]: 'Comercial',
  [PropertyKind.HOUSE]: 'Casa',
  [PropertyKind.LAND]: 'Terreno',
  [PropertyKind.OTHER]: 'Outro',
  [PropertyKind.PARKING_SPACE]: 'Vaga/box',
  [PropertyKind.RURAL]: 'Rural',
  [PropertyKind.UNIDENTIFIED]: 'Não identificado',
};

export function propertyKindLabel(kind: PropertyKind): string {
  return propertyKindLabels[kind];
}

export function reviewSubjectLabel(subject: ReviewSubject): string {
  const assumption = enumValue(Object.values(DealAssumption), subject);
  if (assumption != null) {
    return dealAssumptionLabel(assumption);
  }
  const item = enumValue(Object.values(ChecklistItem), subject);
  return item == null ? subject : checklistLabel(item);
}

const saleTermsPartLabels: Readonly<Record<SaleTermsPart, string>> = {
  [SaleTermsPart.AUCTIONEER]: 'Leiloeiro',
  [SaleTermsPart.COMMISSION_RULE]: 'Regra da comissão',
  [SaleTermsPart.DECLARED_DEBTS]: 'Dívidas declaradas',
  [SaleTermsPart.FGTS_ACCEPTANCE]: 'FGTS',
  [SaleTermsPart.FINANCING_ACCEPTANCE]: 'Financiamento',
  [SaleTermsPart.OCCUPANCY]: 'Ocupação',
  [SaleTermsPart.PAYMENT_RULES]: 'Regras de pagamento',
  [SaleTermsPart.SOURCE]: 'Fonte',
  [SaleTermsPart.STAGES]: 'Praças',
};

export function saleTermsPartLabel(part: SaleTermsPart): string {
  return saleTermsPartLabels[part];
}

const saleTypeLabels: Readonly<Record<SaleType, string>> = {
  [SaleType.DIRECT_SALE]: 'Venda direta',
  [SaleType.EXTRAJUDICIAL]: 'Leilão extrajudicial',
  [SaleType.ISOLATED_PRODUCTIVE_UNIT]: 'Unidade produtiva isolada',
  [SaleType.JUDICIAL]: 'Leilão judicial',
  [SaleType.OPEN_BIDDING]: 'Licitação aberta',
};

export function saleTypeLabel(saleType: SaleType): string {
  return saleTypeLabels[saleType];
}

const scenarioCaseLabels: Readonly<Record<ScenarioCase, string>> = {
  [ScenarioCase.LIKELY]: 'Provável',
  [ScenarioCase.OPTIMISTIC]: 'Otimista',
  [ScenarioCase.PESSIMISTIC]: 'Pessimista',
};

export function scenarioCaseLabel(scenarioCase: ScenarioCase): string {
  return scenarioCaseLabels[scenarioCase];
}

const riskLevelLabels: Readonly<Record<RiskLevel, string>> = {
  [RiskLevel.HIGH]: 'Alto',
  [RiskLevel.LOW]: 'Baixo',
  [RiskLevel.MEDIUM]: 'Médio',
};

export function riskLevelLabel(level: RiskLevel): string {
  return riskLevelLabels[level];
}

const debtLikelihoodLabels: Readonly<Record<DebtLikelihood, string>> = {
  [DebtLikelihood.HIGH]: 'alta',
  [DebtLikelihood.LOW]: 'baixa',
  [DebtLikelihood.MEDIUM]: 'média',
};

export function debtLikelihoodLabel(likelihood: DebtLikelihood): string {
  return debtLikelihoodLabels[likelihood];
}

const comparableReachLabels: Readonly<Record<ComparableReach, string>> = {
  [ComparableReach.BUILDING]: 'Mesmo condomínio',
  [ComparableReach.NEIGHBORHOOD]: 'Mesmo bairro',
  [ComparableReach.STREET]: 'Mesma rua',
};

export function comparableReachLabel(reach: ComparableReach): string {
  return comparableReachLabels[reach];
}

const afterAuctionStepLabels: Readonly<Record<AfterAuctionStep, string>> = {
  [AfterAuctionStep.END_LEASE]: 'Decidir sobre a locação',
  [AfterAuctionStep.EVICT]: 'Desocupar o imóvel',
  [AfterAuctionStep.PAY_BID]: 'Pagar o lance',
  [AfterAuctionStep.PAY_COMMISSION]: 'Pagar a comissão do leiloeiro',
  [AfterAuctionStep.PAY_TRANSFER_TAX]: 'Pagar o ITBI',
  [AfterAuctionStep.REGISTER]: 'Registrar no cartório',
  [AfterAuctionStep.REQUEST_TITLE]: 'Pedir a carta de arrematação ou assinar a escritura',
  [AfterAuctionStep.WAIT_CHALLENGE]: 'Esperar o prazo para alegação de vício',
};

export function afterAuctionStepLabel(step: AfterAuctionStep): string {
  return afterAuctionStepLabels[step];
}

const resaleDocumentLabels: Readonly<Record<ResaleDocument, string>> = {
  [ResaleDocument.CONDOMINIUM_CERTIFICATE]: 'Declaração de quitação do condomínio',
  [ResaleDocument.COURT_CERTIFICATES]: `Certidões cíveis, trabalhistas, federais e criminais dos vendedores, que podem levar de ${groupedNumber(CERTIFICATE_MINIMUM_DAY_COUNT)} a ${countedText(CERTIFICATE_MAXIMUM_DAY_COUNT, 'dia', 'dias')}`,
  [ResaleDocument.MUNICIPAL_TAX_CERTIFICATE]: 'Certidão negativa de IPTU',
  [ResaleDocument.PERSONAL_DOCUMENTS]:
    'Documentos dos vendedores e a certidão de nascimento ou de casamento',
  [ResaleDocument.PROPERTY_RECORD]: 'Matrícula atualizada, sem ônus nem gravame',
};

export function resaleDocumentLabel(document: ResaleDocument): string {
  return resaleDocumentLabels[document];
}

const timingLabels: Readonly<Record<CostTiming, string>> = {
  [CostTiming.AT_SALE]: 'Na venda',
  [CostTiming.BEFORE_SALE]: 'Antes da venda',
};

export function timingLabel(timing: CostTiming): string {
  return timingLabels[timing];
}

const dealAssumptionLabels: Readonly<Record<DealAssumption, string>> = {
  [DealAssumption.DEBT_PAYER]: 'Quem paga as dívidas registradas',
  [DealAssumption.INCOME_TAX_RATE]: 'Alíquota de IR sobre o ganho',
  [DealAssumption.PURCHASE_STRUCTURE]: 'Estrutura de compra do grupo',
  [DealAssumption.RENOVATION_COST]: 'Custo da reforma e estado da construção',
};

function dealAssumptionLabel(assumption: DealAssumption): string {
  return dealAssumptionLabels[assumption];
}
