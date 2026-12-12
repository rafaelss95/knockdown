import type {
  AssumptionsRequest,
  BidRequest,
  BidProgressStatusRequest,
  ChecklistRequest,
  ClassifyRequest,
  ComparableRequest,
  CostLineRequest,
  DealMemberRequest,
  DealTermsRequest,
  DebtRequest,
  DisplayNameRequest,
  DocumentsRequest,
  FieldRequest,
  GroupSimulationRequest,
  ListingReadingRequest,
  ListSearchRequest,
  LotSelectionRequest,
  MemberRequest,
  MoveRequest,
  NewGroupRequest,
  NewLotRequest,
  RecordReadingRequest,
  ReviewRequest,
  RuleRequest,
  SaleTermsRequest,
  ScenarioRequest,
  SearchRequest,
  ShareModeRequest,
  VoteRequest,
  RoleRequest,
} from '#source/contract/api';
import type { JsonBody } from '#source/contract/request-body';
import type { Evidence } from '#source/domain/evidence';
import type { LotFieldValue } from '#source/domain/lot';
import type { AuctionStage } from '#source/domain/sale-terms';
import { ValidationError } from '#source/application/validation-error';
import { groupNameForm, memberForm } from '#source/contract/forms';
import { listFilterFrom, listQuery } from '#source/contract/list-query';
import {
  bodyBoolean,
  bodyEnum,
  bodyEnums,
  bodyFields,
  bodyInteger,
  bodyIntegers,
  bodyObject,
  bodyObjects,
  bodyOf,
  bodyText,
  bodyTexts,
} from '#source/contract/request-body';
import { BidProblem, BidProgressStatus, PaymentMethod } from '#source/domain/bid';
import { ComparableReach } from '#source/domain/comparable';
import { CostGroup, CostLineKind, CostTiming, isRateKind } from '#source/domain/cost-line';
import { DebtKind, DebtPayer, DebtProblem, DebtPaymentStatus } from '#source/domain/debt';
import { DecisionRule, DecisionSubject, VoteChoice } from '#source/domain/decision';
import { ChecklistItem, ChecklistAnswerStatus, SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import {
  GroupRole,
  GroupSettingsProblem,
  MemberRole,
  PurchaseStructure,
  ShareMode,
} from '#source/domain/group';
import { isFloorNumber, LotField, PropertyKind } from '#source/domain/lot';
import { FieldProblem } from '#source/domain/lot-evidence';
import { isValidSelection, SelectionProblem } from '#source/domain/lot-selection';
import { PipelineColumn } from '#source/domain/pipeline';
import { NoticeKind, RecordFlag, SaleObject } from '#source/domain/record-reading';
import { allReviewSubjects, Profession } from '#source/domain/review';
import { Acceptance, Occupancy } from '#source/domain/sale-terms';

const FILE_PROBLEM = 'request-file';

export function parseEmptyRequest(value: unknown): EmptyRequest {
  bodyOf(value);
  return {};
}

export function parseFileRequest(value: unknown): FileRequest {
  if (!(value instanceof Uint8Array)) {
    throw new ValidationError([FILE_PROBLEM]);
  }
  return new Uint8Array(value);
}

export function parseDisplayNameRequest(value: unknown): DisplayNameRequest {
  return { displayName: bodyText(bodyOf(value), 'displayName') };
}

export function parseListingReadingRequest(value: unknown): ListingReadingRequest {
  const body = bodyOf(value);
  return { link: bodyText(body, 'link'), text: bodyText(body, 'text') };
}

function evidenceFrom(body: JsonBody, fallback: EvidenceClass): Evidence {
  return {
    evidenceClass: bodyEnum(body, 'evidenceClass', Object.values(EvidenceClass)) ?? fallback,
    source: bodyText(body, 'source'),
  };
}

export function parseScenarioRequest(value: unknown): ScenarioRequest {
  const body = bodyOf(value);
  return {
    monthsToSale: bodyInteger(body, 'monthsToSale'),
    plannedBidInCents: bodyInteger(body, 'plannedBidInCents'),
    salePriceEvidence: evidenceFrom(bodyObject(body, 'salePriceEvidence'), EvidenceClass.MISSING),
    salePriceInCents: bodyInteger(body, 'salePriceInCents'),
    targetProfitInCents: bodyInteger(body, 'targetProfitInCents') ?? 0,
  };
}

export function parseCostLineRequest(value: unknown): CostLineRequest {
  const body = bodyOf(value);
  const kind = bodyEnum(body, 'kind', Object.values(CostLineKind)) ?? CostLineKind.FIXED;
  return {
    amountInCents: isRateKind(kind) ? null : bodyInteger(body, 'amountInCents'),
    evidence: evidenceFrom(bodyObject(body, 'evidence'), EvidenceClass.HYPOTHESIS),
    group: bodyEnum(body, 'group', Object.values(CostGroup)) ?? CostGroup.ACQUISITION,
    isItemized: bodyBoolean(body, 'isItemized'),
    kind,
    label: bodyText(body, 'label'),
    rateInBasisPoints: isRateKind(kind) ? bodyInteger(body, 'rateInBasisPoints') : null,
    timing: bodyEnum(body, 'timing', Object.values(CostTiming)) ?? CostTiming.BEFORE_SALE,
  };
}

export function parseDocumentsRequest(value: unknown): DocumentsRequest {
  const body = bodyOf(value);
  return {
    noticeLink: bodyText(body, 'noticeLink'),
    propertyRecordLink: bodyText(body, 'propertyRecordLink'),
    sourceLink: bodyText(body, 'sourceLink'),
  };
}

export function parseChecklistRequest(value: unknown): ChecklistRequest {
  const body = bodyOf(value);
  const item = bodyEnum(body, 'item', Object.values(ChecklistItem));
  const answerStatus = bodyEnum(body, 'answerStatus', Object.values(ChecklistAnswerStatus));
  if (item == null || answerStatus == null) {
    throw new ValidationError(['checklist']);
  }
  return { answerStatus, item, note: bodyText(body, 'note'), source: bodyText(body, 'source') };
}

export function parseComparableRequest(value: unknown): ComparableRequest {
  const body = bodyOf(value);
  const reach = bodyEnum(body, 'reach', Object.values(ComparableReach));
  if (reach == null) {
    throw new ValidationError(['comparable']);
  }
  return {
    areaInSquareDecimeters: bodyInteger(body, 'areaInSquareDecimeters') ?? 0,
    link: bodyText(body, 'link'),
    observedOn: bodyText(body, 'observedOn'),
    priceInCents: bodyInteger(body, 'priceInCents') ?? 0,
    reach,
  };
}

export function parseDebtRequest(value: unknown): DebtRequest {
  const body = bodyOf(value);
  const kind = bodyEnum(body, 'kind', Object.values(DebtKind));
  const paymentStatus = bodyEnum(body, 'paymentStatus', Object.values(DebtPaymentStatus));
  const payer = bodyEnum(body, 'payer', Object.values(DebtPayer));
  if (kind == null || paymentStatus == null || payer == null) {
    throw new ValidationError(['debt']);
  }
  const principalInCents = bodyInteger(body, 'principalInCents');
  if (principalInCents == null) {
    throw new ValidationError([DebtProblem.AMOUNTS]);
  }
  return {
    description: bodyText(body, 'description'),
    fineInCents: bodyInteger(body, 'fineInCents') ?? 0,
    interestInCents: bodyInteger(body, 'interestInCents') ?? 0,
    kind,
    payer,
    paymentStatus,
    principalInCents,
    referenceDate: bodyText(body, 'referenceDate'),
    source: bodyText(body, 'source'),
    year: bodyInteger(body, 'year'),
  };
}

export function parseFieldRequest(value: unknown): FieldRequest {
  const body = bodyOf(value);
  const lotField = bodyEnum(body, 'field', Object.values(LotField));
  const evidenceBody = bodyObject(body, 'evidence');
  const evidenceClass = bodyEnum(evidenceBody, 'evidenceClass', Object.values(EvidenceClass));
  if (lotField == null || evidenceClass == null) {
    throw new ValidationError(['field']);
  }
  return {
    evidence: { evidenceClass, source: bodyText(evidenceBody, 'source') },
    field: lotField,
    value: fieldValueFrom(lotField, body.get('value') ?? null),
  };
}

function fieldValueFrom(lotField: LotField, value: unknown): LotFieldValue {
  if (value == null) {
    return null;
  }
  switch (lotField) {
    case LotField.APPRAISAL_VALUE:
    case LotField.BATHROOMS:
    case LotField.DISCOUNT:
    case LotField.ELEVATOR:
    case LotField.FLOOR:
    case LotField.PRICE:
    case LotField.PRIVATE_AREA:
    case LotField.TOTAL_AREA:
      return countValueFrom(value);
    case LotField.SALE_TYPE:
      return saleTypeValueFrom(value);
  }
}

function countValueFrom(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new ValidationError([FieldProblem.VALUE_KIND]);
  }
  return value;
}

function saleTypeValueFrom(value: unknown): SaleType {
  const saleType = Object.values(SaleType).find((member) => member === value) ?? null;
  if (saleType == null) {
    throw new ValidationError([FieldProblem.VALUE_KIND]);
  }
  return saleType;
}

export function parseRecordReadingRequest(value: unknown): RecordReadingRequest {
  const body = bodyOf(value);
  const saleObject = bodyEnum(body, 'saleObject', Object.values(SaleObject));
  const notified = body.get('isMortgageCreditorNotified') ?? null;
  const debtorNotified = body.get('isDebtorNotified') ?? null;
  const datesNotified = body.get('isDebtorToldOfDates') ?? null;
  const appraisalDate = bodyText(body, 'appraisalDate');
  const answers = [notified, debtorNotified, datesNotified];
  if (
    saleObject == null ||
    answers.some((answer) => answer != null && typeof answer !== 'boolean')
  ) {
    throw new ValidationError(['record-reading']);
  }
  return {
    appraisalDate: appraisalDate.length === 0 ? null : appraisalDate,
    attachmentCount: bodyInteger(body, 'attachmentCount') ?? 0,
    contractBalanceInCents: bodyInteger(body, 'contractBalanceInCents'),
    flags: bodyEnums(body, 'flags', Object.values(RecordFlag)),
    isDebtorNotified: typeof debtorNotified === 'boolean' ? debtorNotified : null,
    isDebtorToldOfDates: typeof datesNotified === 'boolean' ? datesNotified : null,
    isMortgageCreditorNotified: typeof notified === 'boolean' ? notified : null,
    noticeKind: bodyEnum(body, 'noticeKind', Object.values(NoticeKind)),
    saleObject,
    source: bodyText(body, 'source'),
  };
}

export function parseSaleTermsRequest(value: unknown): SaleTermsRequest {
  const body = bodyOf(value);
  const financingAcceptance = bodyEnum(body, 'financingAcceptance', Object.values(Acceptance));
  const fgtsAcceptance = bodyEnum(body, 'fgtsAcceptance', Object.values(Acceptance));
  const occupancy = bodyEnum(body, 'occupancy', Object.values(Occupancy));
  if (financingAcceptance == null || fgtsAcceptance == null || occupancy == null) {
    throw new ValidationError(['sale-terms']);
  }
  return {
    auctioneer: bodyText(body, 'auctioneer'),
    commissionRule: bodyText(body, 'commissionRule'),
    declaredDebts: bodyText(body, 'declaredDebts'),
    fgtsAcceptance,
    financingAcceptance,
    occupancy,
    paymentRules: bodyText(body, 'paymentRules'),
    source: bodyText(body, 'source'),
    stages: stagesFrom(body),
  };
}

function stagesFrom(body: JsonBody): AuctionStage[] {
  const stages: AuctionStage[] = [];
  for (const stage of bodyObjects(body, 'stages')) {
    const startsOn = bodyText(stage, 'startsOn');
    if (startsOn.length === 0) {
      continue;
    }
    const startsAt = bodyText(stage, 'startsAt');
    stages.push({
      minimumPriceInCents: bodyInteger(stage, 'minimumPriceInCents'),
      startsAt: startsAt.length === 0 ? null : startsAt,
      startsOn,
    });
  }
  return stages;
}

export function parseReviewRequest(value: unknown): ReviewRequest {
  const body = bodyOf(value);
  const profession = bodyEnum(body, 'profession', Object.values(Profession));
  if (profession == null) {
    throw new ValidationError(['profession']);
  }
  const subjects = bodyEnums(body, 'subjects', allReviewSubjects());
  return {
    profession,
    professionalName: bodyText(body, 'professionalName'),
    registrationNumber: bodyText(body, 'registrationNumber'),
    reviewedOn: bodyText(body, 'reviewedOn'),
    scope: bodyText(body, 'scope'),
    subjects,
  };
}

export function parseVoteRequest(value: unknown): VoteRequest {
  const body = bodyOf(value);
  const subject = bodyEnum(body, 'subject', Object.values(DecisionSubject));
  const choice = bodyEnum(body, 'choice', Object.values(VoteChoice));
  if (subject == null || choice == null) {
    throw new ValidationError(['vote']);
  }
  return { choice, subject };
}

export function parseLotSelectionRequest(value: unknown): LotSelectionRequest {
  const opportunityIds = bodyTexts(bodyOf(value), 'opportunityIds');
  if (!isValidSelection(opportunityIds)) {
    throw new ValidationError([SelectionProblem.SELECTION]);
  }
  return { opportunityIds };
}

export function parseClassifyRequest(value: unknown): ClassifyRequest {
  const { opportunityIds } = parseLotSelectionRequest(value);
  const { reason, to } = parseMoveRequest(value);
  return { opportunityIds, reason, to };
}

export function parseMoveRequest(value: unknown): MoveRequest {
  const body = bodyOf(value);
  const to = bodyEnum(body, 'to', Object.values(PipelineColumn));
  if (to == null) {
    throw new ValidationError(['column']);
  }
  return { reason: bodyText(body, 'reason'), to };
}

export function parseDealMemberRequest(value: unknown): DealMemberRequest {
  const body = bodyOf(value);
  return {
    maximumContributionInCents: bodyInteger(body, 'maximumContributionInCents'),
    role: bodyEnum(body, 'role', Object.values(MemberRole)) ?? MemberRole.MEMBER,
    typedShareInBasisPoints: bodyInteger(body, 'typedShareInBasisPoints'),
  };
}

export function parseShareModeRequest(value: unknown): ShareModeRequest {
  const body = bodyOf(value);
  const mode = bodyEnum(body, 'shareMode', Object.values(ShareMode));
  if (mode == null) {
    throw new ValidationError(['share-mode']);
  }
  return { shareMode: mode };
}

export function parseDealTermsRequest(value: unknown): DealTermsRequest {
  const body = bodyOf(value);
  return {
    exitRule: bodyText(body, 'exitRule'),
    purchaseStructure: bodyEnum(body, 'purchaseStructure', Object.values(PurchaseStructure)),
  };
}

export function parseBidRequest(value: unknown): BidRequest {
  const body = bodyOf(value);
  const amountInCents = bodyInteger(body, 'amountInCents');
  const progressStatus = bodyEnum(body, 'progressStatus', Object.values(BidProgressStatus));
  if (amountInCents == null || progressStatus == null) {
    throw new ValidationError(['bid']);
  }
  const isConfirmed = bodyBoolean(body, 'isConfirmed');
  if (progressStatus === BidProgressStatus.PLACED && !isConfirmed) {
    throw new ValidationError(['bid-confirmation']);
  }
  const terms = bodyObject(body, 'terms');
  return {
    amountInCents,
    isConfirmed,
    progressStatus,
    terms: {
      depositInCents: bodyInteger(terms, 'depositInCents'),
      paymentMethod: bodyEnum(terms, 'paymentMethod', Object.values(PaymentMethod)),
      stageNumber: bodyInteger(terms, 'stageNumber'),
    },
  };
}

export function parseBidProgressStatusRequest(value: unknown): BidProgressStatusRequest {
  const body = bodyOf(value);
  const progressStatus = bodyEnum(body, 'progressStatus', Object.values(BidProgressStatus));
  if (progressStatus == null) {
    throw new ValidationError([BidProblem.PROGRESS_STATUS]);
  }
  return { progressStatus };
}

export function parseGroupSimulationRequest(value: unknown): GroupSimulationRequest {
  const body = bodyOf(value);
  const shareModeValue = bodyEnum(body, 'shareMode', Object.values(ShareMode));
  if (shareModeValue == null) {
    throw new ValidationError(['share-mode']);
  }
  const contributions = bodyIntegers(body, 'contributionsInCents');
  const contributionsInCents: number[] = [];
  for (const contribution of contributions) {
    if (contribution == null) {
      throw new ValidationError(['contributions']);
    }
    contributionsInCents.push(contribution);
  }
  return {
    contributionsInCents,
    shareMode: shareModeValue,
    typedSharesInBasisPoints: bodyIntegers(body, 'typedSharesInBasisPoints'),
  };
}

export function parseAssumptionsRequest(value: unknown): AssumptionsRequest {
  const body = bodyOf(value);
  return {
    appraisalShareInBasisPoints: bodyInteger(body, 'appraisalShareInBasisPoints'),
    auctioneerCommissionInBasisPoints: bodyInteger(body, 'auctioneerCommissionInBasisPoints'),
    brokerageInBasisPoints: bodyInteger(body, 'brokerageInBasisPoints'),
    cityPrices: bodyObjects(body, 'cityPrices').map((price) => ({
      city: bodyText(price, 'city'),
      neighborhood: bodyText(price, 'neighborhood'),
      pricePerSquareMeterInCents: bodyInteger(price, 'pricePerSquareMeterInCents') ?? -1,
      state: bodyText(price, 'state'),
    })),
    condominiumFeePerMonthInCents: bodyInteger(body, 'condominiumFeePerMonthInCents'),
    deedAndRegistrationInCents: bodyInteger(body, 'deedAndRegistrationInCents'),
    documentsInCents: bodyInteger(body, 'documentsInCents'),
    evictionFeesInCents: bodyInteger(body, 'evictionFeesInCents'),
    evictionInCents: bodyInteger(body, 'evictionInCents'),
    incomeTaxInBasisPoints: bodyInteger(body, 'incomeTaxInBasisPoints'),
    legalAdvisoryInBasisPoints: bodyInteger(body, 'legalAdvisoryInBasisPoints'),
    monthsToSale: bodyInteger(body, 'monthsToSale'),
    municipalPropertyTaxPerMonthInCents: bodyInteger(body, 'municipalPropertyTaxPerMonthInCents'),
    propertyTransferTaxInBasisPoints: bodyInteger(body, 'propertyTransferTaxInBasisPoints'),
    renovationInCents: bodyInteger(body, 'renovationInCents'),
    renovationPerSquareMeterInCents: bodyInteger(body, 'renovationPerSquareMeterInCents'),
    targetReturnInBasisPoints: bodyInteger(body, 'targetReturnInBasisPoints'),
  };
}

export function parseListSearchRequest(value: unknown): ListSearchRequest {
  const body = bodyOf(value);
  const filter = listFilterFrom(new URLSearchParams(bodyText(body, 'query')));
  return { name: bodyText(body, 'name'), query: listQuery(filter, 1).toString() };
}

export function parseNewGroupRequest(value: unknown): NewGroupRequest {
  return bodyFields(value, groupNameForm);
}

export function parseRoleRequest(value: unknown): RoleRequest {
  const role = bodyEnum(bodyOf(value), 'role', Object.values(GroupRole));
  if (role == null) {
    throw new ValidationError([GroupSettingsProblem.ROLE]);
  }
  return { role };
}

export function parseMemberRequest(value: unknown): MemberRequest {
  return bodyFields(value, memberForm);
}

export function parseSearchRequest(value: unknown): SearchRequest {
  const body = bodyOf(value);
  return {
    cities: bodyTexts(body, 'cities').filter((city) => city.length > 0),
    kinds: bodyEnums(body, 'kinds', Object.values(PropertyKind)),
    maximumPriceInCents: bodyInteger(body, 'maximumPriceInCents'),
    minimumDiscountInBasisPoints: bodyInteger(body, 'minimumDiscountInBasisPoints'),
    saleTypes: bodyEnums(body, 'saleTypes', Object.values(SaleType)),
    states: bodyTexts(body, 'states').flatMap((state) =>
      state.length === 0 ? [] : [state.toUpperCase()],
    ),
  };
}

export function parseNewLotRequest(value: unknown): NewLotRequest {
  const body = bodyOf(value);
  const state = bodyText(body, 'state').toUpperCase();
  if (!/^[A-Z]{2}$/u.test(state)) {
    throw new ValidationError(['state']);
  }
  const floorNumber = bodyInteger(body, 'floorNumber');
  if (floorNumber != null && !isFloorNumber(floorNumber)) {
    throw new ValidationError(['floor']);
  }
  return {
    address: bodyText(body, 'address'),
    appraisalValueInCents: bodyInteger(body, 'appraisalValueInCents'),
    bathroomCount: bodyInteger(body, 'bathroomCount'),
    bedroomCount: bodyInteger(body, 'bedroomCount'),
    city: bodyText(body, 'city'),
    description: bodyText(body, 'description'),
    floorNumber,
    kind: bodyEnum(body, 'kind', Object.values(PropertyKind)),
    link: bodyText(body, 'link'),
    neighborhood: bodyText(body, 'neighborhood'),
    parkingSpaceCount: bodyInteger(body, 'parkingSpaceCount'),
    priceInCents: bodyInteger(body, 'priceInCents'),
    privateAreaInSquareDecimeters: bodyInteger(body, 'privateAreaInSquareDecimeters'),
    recordNumber: bodyText(body, 'recordNumber').trim(),
    saleType: bodyEnum(body, 'saleType', Object.values(SaleType)),
    state,
    totalAreaInSquareDecimeters: bodyInteger(body, 'totalAreaInSquareDecimeters'),
  };
}

export function parseRuleRequest(value: unknown): RuleRequest {
  const body = bodyOf(value);
  const subject = bodyEnum(body, 'subject', Object.values(DecisionSubject));
  const decisionRule = bodyEnum(body, 'rule', Object.values(DecisionRule));
  if (subject == null || decisionRule == null) {
    throw new ValidationError(['rule']);
  }
  return { rule: decisionRule, subject };
}

export type EmptyRequest = Readonly<Record<string, never>>;

export type FileRequest = Uint8Array<ArrayBuffer>;
