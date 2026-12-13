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
import { NoticeKind, RecordFlag, RiskLevel, SaleObject } from '#source/domain/record-reading';
import { DealAssumption, Profession } from '#source/domain/review';
import { Acceptance, Occupancy, SaleTermsPart } from '#source/domain/sale-terms';
import { ScenarioInput } from '#source/domain/scenario';
import { ScenarioCase } from '#source/domain/scenario-cases';

export function acceptanceLabel(acceptance: Acceptance): string {
  switch (acceptance) {
    case Acceptance.ACCEPTED:
      return 'Aceito neste lote';
    case Acceptance.PENDING:
      return 'Não confirmado';
    case Acceptance.REFUSED:
      return 'Não aceito neste lote';
  }
}

export function checklistLabel(item: ChecklistItem): string {
  switch (item) {
    case ChecklistItem.APPEAL_RISK:
      return 'Recursos pendentes contra a venda';
    case ChecklistItem.AREA_AND_REGULARIZATION:
      return 'Área e regularização da construção';
    case ChecklistItem.ASSETS_INCLUDED:
      return 'Bens incluídos na unidade';
    case ChecklistItem.AUCTION_NOTICE:
      return 'Edital lido';
    case ChecklistItem.AUCTION_STAGES:
      return 'Datas da primeira e da segunda praça';
    case ChecklistItem.COMMISSION:
      return 'Comissão do leiloeiro';
    case ChecklistItem.CONDOMINIUM_DEBTS:
      return 'Dívidas de condomínio';
    case ChecklistItem.COURT_APPROVAL:
      return 'Homologação judicial da venda';
    case ChecklistItem.COURT_CASE:
      return 'Número e andamento do processo';
    case ChecklistItem.DEBT_RESPONSIBILITY:
      return 'Quem paga as dívidas segundo o edital';
    case ChecklistItem.DEPOSIT_RULES:
      return 'Regras da caução';
    case ChecklistItem.EVICTION_STEPS:
      return 'Etapas e custos da desocupação';
    case ChecklistItem.FINANCING:
      return 'Aceite de financiamento e FGTS neste lote';
    case ChecklistItem.FORMER_OWNER_PREFERENCE:
      return 'Direito de preferência do antigo dono';
    case ChecklistItem.LIENS:
      return 'Ônus na matrícula';
    case ChecklistItem.MUNICIPAL_PROPERTY_TAX:
      return 'Dívida de IPTU';
    case ChecklistItem.OCCUPANCY:
      return 'Ocupação';
    case ChecklistItem.PAYMENT_RULES:
      return 'Regras de pagamento';
    case ChecklistItem.POSSESSION_ORDER:
      return 'Ordem de imissão na posse';
    case ChecklistItem.PROPERTY_RECORD:
      return 'Matrícula atualizada';
    case ChecklistItem.PROPOSAL_RULES:
      return 'Regras da proposta';
    case ChecklistItem.REGISTRATION_COSTS:
      return 'Custos de ITBI, escritura e registro';
    case ChecklistItem.SUCCESSION_RISK:
      return 'Risco de herdar as dívidas da empresa';
  }
}

export function checklistAnswerStatusLabel(answerStatus: ChecklistAnswerStatus): string {
  switch (answerStatus) {
    case ChecklistAnswerStatus.CLEAR:
      return 'Sem problema';
    case ChecklistAnswerStatus.CONCERN:
      return 'Com problema';
    case ChecklistAnswerStatus.OPEN:
      return 'Em aberto';
  }
}

export function costGroupLabel(group: CostGroup): string {
  switch (group) {
    case CostGroup.ACQUISITION:
      return 'Aquisição';
    case CostGroup.CARRYING:
      return 'Manutenção';
    case CostGroup.EXIT:
      return 'Saída';
    case CostGroup.REGULARIZATION:
      return 'Regularização e posse';
    case CostGroup.RENOVATION:
      return 'Reforma';
    case CostGroup.TAX:
      return 'Imposto';
  }
}

export function costKindLabel(kind: CostLineKind): string {
  switch (kind) {
    case CostLineKind.AGGREGATE:
      return 'Agregado a detalhar';
    case CostLineKind.FIXED:
      return 'Fixo';
    case CostLineKind.INCOME_TAX:
      return 'Alíquota de IR sobre o ganho';
    case CostLineKind.MONTHLY:
      return 'Mensal';
    case CostLineKind.PERCENTAGE_OF_BID:
      return 'Percentual do lance';
    case CostLineKind.PERCENTAGE_OF_SALE:
      return 'Percentual do preço de venda';
  }
}

export function debtKindLabel(kind: DebtKind): string {
  switch (kind) {
    case DebtKind.CONDOMINIUM:
      return 'Condomínio';
    case DebtKind.CONSTRUCTION_SOCIAL_SECURITY:
      return 'INSS de obra';
    case DebtKind.FIRE_SAFETY_FEE:
      return 'Taxa de bombeiros';
    case DebtKind.LAUDEMIUM:
      return 'Foro e laudêmio';
    case DebtKind.MUNICIPAL_PROPERTY_TAX:
      return 'IPTU';
    case DebtKind.OTHER:
      return 'Outra';
  }
}

export function debtPayerLabel(payer: DebtPayer): string {
  switch (payer) {
    case DebtPayer.BUYER:
      return 'O comprador';
    case DebtPayer.SALE_PROCEEDS:
      return 'O preço da venda';
    case DebtPayer.SELLER:
      return 'O vendedor';
  }
}

export function debtPeriodLabel(period: DebtPeriod): string {
  switch (period) {
    case DebtPeriod.ACQUISITION_YEAR:
      return 'Do ano da aquisição';
    case DebtPeriod.AFTER_ACQUISITION:
      return 'Dos anos depois da aquisição';
    case DebtPeriod.BEFORE_ACQUISITION:
      return 'Dos anos antes da aquisição';
    case DebtPeriod.WITHOUT_YEAR:
      return 'Sem ano';
  }
}

export function debtPaymentStatusLabel(paymentStatus: DebtPaymentStatus): string {
  switch (paymentStatus) {
    case DebtPaymentStatus.ACTIVE_DEBT:
      return 'Em dívida ativa';
    case DebtPaymentStatus.INSTALLMENTS:
      return 'Parcelada';
    case DebtPaymentStatus.OPEN:
      return 'Em aberto';
  }
}

export function evidenceLabel(evidenceClass: EvidenceClass): string {
  switch (evidenceClass) {
    case EvidenceClass.CONFIRMED:
      return 'Confirmado';
    case EvidenceClass.HYPOTHESIS:
      return 'Hipótese';
    case EvidenceClass.MISSING:
      return 'Faltando';
    case EvidenceClass.REPORTED:
      return 'Informado';
  }
}

export function linkKindLabel(kind: LinkKind): string {
  switch (kind) {
    case LinkKind.NOTICE:
      return 'Edital';
    case LinkKind.PROPERTY_RECORD:
      return 'Matrícula';
    case LinkKind.SOURCE:
      return 'Link da fonte';
  }
}

export function lotFieldLabel(field: LotField): string {
  switch (field) {
    case LotField.APPRAISAL_VALUE:
      return 'Valor de avaliação';
    case LotField.BATHROOMS:
      return 'Banheiros';
    case LotField.DISCOUNT:
      return 'Desconto';
    case LotField.ELEVATOR:
      return 'Elevador';
    case LotField.FLOOR:
      return 'Andar';
    case LotField.PRICE:
      return 'Preço';
    case LotField.PRIVATE_AREA:
      return 'Área privativa';
    case LotField.SALE_TYPE:
      return 'Modalidade de venda';
    case LotField.TOTAL_AREA:
      return 'Área total';
  }
}

export function listingFieldLabel(field: ListingField): string {
  switch (field) {
    case ListingField.ADDRESS:
      return screenCopy.address.street;
    case ListingField.APPRAISAL:
      return copy.lot.appraisal;
    case ListingField.BATHROOMS:
      return screenCopy.filter.bathrooms;
    case ListingField.BEDROOMS:
      return screenCopy.filter.bedrooms;
    case ListingField.CITY:
      return screenCopy.address.city;
    case ListingField.DESCRIPTION:
      return copy.common.description;
    case ListingField.FLOOR:
      return screenCopy.property.floor;
    case ListingField.KIND:
      return screenCopy.property.kind;
    case ListingField.NEIGHBORHOOD:
      return screenCopy.address.neighborhood;
    case ListingField.PARKING:
      return screenCopy.property.garage;
    case ListingField.PRICE:
      return screenCopy.auction.firstStagePrice;
    case ListingField.PRIVATE_AREA:
      return screenCopy.property.privateArea;
    case ListingField.RECORD_NUMBER:
      return screenCopy.reading.recordNumberLabel;
    case ListingField.SALE_TYPE:
      return screenCopy.saleTerms.type;
    case ListingField.STATE:
      return screenCopy.address.state;
    case ListingField.TOTAL_AREA:
      return screenCopy.property.totalArea;
  }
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

export function occupancyLabel(occupancy: Occupancy): string {
  switch (occupancy) {
    case Occupancy.OCCUPIED:
      return 'Ocupado';
    case Occupancy.UNKNOWN:
      return 'Não declarado';
    case Occupancy.VACANT:
      return 'Desocupado';
  }
}

export function professionLabel(profession: Profession): string {
  switch (profession) {
    case Profession.ACCOUNTANT:
      return 'Contador';
    case Profession.ENGINEER:
      return 'Engenheiro';
    case Profession.LAWYER:
      return 'Advogado';
  }
}

export function propertyKindLabel(kind: PropertyKind): string {
  switch (kind) {
    case PropertyKind.APARTMENT:
      return 'Apartamento';
    case PropertyKind.COMMERCIAL:
      return 'Comercial';
    case PropertyKind.HOUSE:
      return 'Casa';
    case PropertyKind.LAND:
      return 'Terreno';
    case PropertyKind.OTHER:
      return 'Outro';
    case PropertyKind.PARKING_SPACE:
      return 'Vaga/box';
    case PropertyKind.RURAL:
      return 'Rural';
    case PropertyKind.UNIDENTIFIED:
      return 'Não identificado';
  }
}

export function reviewSubjectLabel(subject: ReviewSubject): string {
  const assumption = enumValue(Object.values(DealAssumption), subject);
  if (assumption != null) {
    return dealAssumptionLabel(assumption);
  }
  const item = enumValue(Object.values(ChecklistItem), subject);
  return item == null ? subject : checklistLabel(item);
}

export function saleTermsPartLabel(part: SaleTermsPart): string {
  switch (part) {
    case SaleTermsPart.AUCTIONEER:
      return 'Leiloeiro';
    case SaleTermsPart.COMMISSION_RULE:
      return 'Regra da comissão';
    case SaleTermsPart.DECLARED_DEBTS:
      return 'Dívidas declaradas';
    case SaleTermsPart.FGTS_ACCEPTANCE:
      return 'FGTS';
    case SaleTermsPart.FINANCING_ACCEPTANCE:
      return 'Financiamento';
    case SaleTermsPart.OCCUPANCY:
      return 'Ocupação';
    case SaleTermsPart.PAYMENT_RULES:
      return 'Regras de pagamento';
    case SaleTermsPart.SOURCE:
      return 'Fonte';
    case SaleTermsPart.STAGES:
      return 'Praças';
  }
}

export function saleTypeLabel(saleType: SaleType): string {
  switch (saleType) {
    case SaleType.DIRECT_SALE:
      return 'Venda direta';
    case SaleType.EXTRAJUDICIAL:
      return 'Leilão extrajudicial';
    case SaleType.ISOLATED_PRODUCTIVE_UNIT:
      return 'Unidade produtiva isolada';
    case SaleType.JUDICIAL:
      return 'Leilão judicial';
    case SaleType.OPEN_BIDDING:
      return 'Licitação aberta';
  }
}

export function scenarioCaseLabel(scenarioCase: ScenarioCase): string {
  switch (scenarioCase) {
    case ScenarioCase.LIKELY:
      return 'Provável';
    case ScenarioCase.OPTIMISTIC:
      return 'Otimista';
    case ScenarioCase.PESSIMISTIC:
      return 'Pessimista';
  }
}

export function riskLevelLabel(level: RiskLevel): string {
  switch (level) {
    case RiskLevel.HIGH:
      return 'Alto';
    case RiskLevel.LOW:
      return 'Baixo';
    case RiskLevel.MEDIUM:
      return 'Médio';
  }
}

export function debtLikelihoodLabel(likelihood: DebtLikelihood): string {
  switch (likelihood) {
    case DebtLikelihood.HIGH:
      return 'alta';
    case DebtLikelihood.LOW:
      return 'baixa';
    case DebtLikelihood.MEDIUM:
      return 'média';
  }
}

export function comparableReachLabel(reach: ComparableReach): string {
  switch (reach) {
    case ComparableReach.BUILDING:
      return 'Mesmo condomínio';
    case ComparableReach.NEIGHBORHOOD:
      return 'Mesmo bairro';
    case ComparableReach.STREET:
      return 'Mesma rua';
  }
}

export function saleObjectLabel(saleObject: SaleObject): string {
  switch (saleObject) {
    case SaleObject.BARE_OWNERSHIP:
      return 'Nua-propriedade';
    case SaleObject.FULL_OWNERSHIP:
      return 'Propriedade plena';
    case SaleObject.IDEAL_FRACTION:
      return 'Parte ideal';
    case SaleObject.RIGHTS:
      return 'Direitos do devedor ou do comprador';
  }
}

export function recordFlagLabel(flag: RecordFlag): string {
  switch (flag) {
    case RecordFlag.ADVERSE_POSSESSION:
      return 'Usucapião';
    case RecordFlag.FIDUCIARY_LIEN:
      return 'Alienação fiduciária';
    case RecordFlag.FOREIRO:
      return 'Imóvel foreiro (aforamento ou terreno de marinha)';
    case RecordFlag.INALIENABILITY:
      return 'Inalienabilidade';
    case RecordFlag.LEASE:
      return 'Locação averbada';
    case RecordFlag.MORTGAGE:
      return 'Hipoteca';
    case RecordFlag.SEPARATE_PARKING:
      return 'Vaga com matrícula própria';
    case RecordFlag.SETTLEMENT_IN_KIND:
      return 'Dação em pagamento';
    case RecordFlag.UNAVAILABILITY:
      return 'Indisponibilidade';
    case RecordFlag.USUFRUCT:
      return 'Usufruto';
  }
}

export function noticeKindLabel(kind: NoticeKind): string {
  switch (kind) {
    case NoticeKind.CREDITORS_RANKING:
      return 'Cita CTN 130 e CPC 908, sem dizer quem paga o que o lance não cobrir';
    case NoticeKind.FREE_OF_LIENS:
      return 'Livre de ônus: o que o lance não cobrir é do devedor';
    case NoticeKind.OTHER_DEBTS_TO_BUYER:
      return 'Só CTN 130, e outros débitos ficam com o arrematante';
    case NoticeKind.PAID_FROM_PRICE:
      return 'IPTU e condomínio saem do lance, e a diferença fica com o arrematante';
  }
}

export function afterAuctionStepLabel(step: AfterAuctionStep): string {
  switch (step) {
    case AfterAuctionStep.END_LEASE:
      return 'Decidir sobre a locação';
    case AfterAuctionStep.EVICT:
      return 'Desocupar o imóvel';
    case AfterAuctionStep.PAY_BID:
      return 'Pagar o lance';
    case AfterAuctionStep.PAY_COMMISSION:
      return 'Pagar a comissão do leiloeiro';
    case AfterAuctionStep.PAY_TRANSFER_TAX:
      return 'Pagar o ITBI';
    case AfterAuctionStep.REGISTER:
      return 'Registrar no cartório';
    case AfterAuctionStep.REQUEST_TITLE:
      return 'Pedir a carta de arrematação ou assinar a escritura';
    case AfterAuctionStep.WAIT_CHALLENGE:
      return 'Esperar o prazo para alegação de vício';
  }
}

export function resaleDocumentLabel(document: ResaleDocument): string {
  switch (document) {
    case ResaleDocument.CONDOMINIUM_CERTIFICATE:
      return 'Declaração de quitação do condomínio';
    case ResaleDocument.COURT_CERTIFICATES:
      return `Certidões cíveis, trabalhistas, federais e criminais dos vendedores, que podem levar de ${groupedNumber(CERTIFICATE_MINIMUM_DAY_COUNT)} a ${countedText(CERTIFICATE_MAXIMUM_DAY_COUNT, 'dia', 'dias')}`;
    case ResaleDocument.MUNICIPAL_TAX_CERTIFICATE:
      return 'Certidão negativa de IPTU';
    case ResaleDocument.PERSONAL_DOCUMENTS:
      return 'Documentos dos vendedores e a certidão de nascimento ou de casamento';
    case ResaleDocument.PROPERTY_RECORD:
      return 'Matrícula atualizada, sem ônus nem gravame';
  }
}

export function timingLabel(timing: CostTiming): string {
  switch (timing) {
    case CostTiming.AT_SALE:
      return 'Na venda';
    case CostTiming.BEFORE_SALE:
      return 'Antes da venda';
  }
}

function dealAssumptionLabel(assumption: DealAssumption): string {
  switch (assumption) {
    case DealAssumption.DEBT_PAYER:
      return 'Quem paga as dívidas registradas';
    case DealAssumption.INCOME_TAX_RATE:
      return 'Alíquota de IR sobre o ganho';
    case DealAssumption.PURCHASE_STRUCTURE:
      return 'Estrutura de compra do grupo';
    case DealAssumption.RENOVATION_COST:
      return 'Custo da reforma e estado da construção';
  }
}
