import { boolean, nullish, object, picklist, union } from 'valibot';
import type {
  ChecklistRequest,
  ComparableRequest,
  DebtRequest,
  DocumentsRequest,
  FieldRequest,
  NewLotRequest,
  RecordReadingRequest,
  ReviewRequest,
  SaleTermsRequest,
} from '#source/contract/api';
import type { RequestReader } from '#source/contract/request-fields';
import type { LotFieldValue } from '#source/domain/lot';
import { ValidationError } from '#source/application/validation-error';
import {
  BODY_PROBLEM,
  defaultNumberField,
  enumField,
  listField,
  numberField,
  optionalEnumField,
  optionalNumberField,
  requestReader,
  textField,
} from '#source/contract/request-fields';
import { ComparableProblem, ComparableReach } from '#source/domain/comparable';
import { DebtKind, DebtPayer, DebtPaymentStatus, DebtProblem } from '#source/domain/debt';
import { ChecklistAnswerStatus, ChecklistItem, SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { NumberKind, TextKind } from '#source/domain/field-limits';
import { LotField, PropertyKind } from '#source/domain/lot';
import { FieldProblem } from '#source/domain/lot-evidence';
import { NoticeKind, RecordFlag, RecordProblem, SaleObject } from '#source/domain/record-reading';
import { allReviewSubjects, Profession, ReviewProblem } from '#source/domain/review';
import { Acceptance, Occupancy, SaleTermsProblem } from '#source/domain/sale-terms';

const CHECKLIST_PROBLEM = 'checklist';
const COMPARABLE_PROBLEM = 'comparable';
const DEBT_PROBLEM = 'debt';
const FIELD_PROBLEM = 'field';
const FLOOR_PROBLEM = 'floor';
const PROFESSION_PROBLEM = 'profession';
const RECORD_READING_PROBLEM = 'record-reading';
const SALE_TERMS_PROBLEM = 'sale-terms';
const STATE_PROBLEM = 'state';
const statePattern = /^[A-Z]{2}$/u;
export const parseChecklistRequest: RequestReader<ChecklistRequest> = requestReader(
  object({
    answerStatus: enumField(ChecklistAnswerStatus, CHECKLIST_PROBLEM),
    item: enumField(ChecklistItem, CHECKLIST_PROBLEM),
    note: textField(TextKind.DESCRIPTION),
    source: textField(TextKind.DESCRIPTION),
  }),
  (fields) => fields,
);

export const parseComparableRequest: RequestReader<ComparableRequest> = requestReader(
  object({
    areaInSquareDecimeters: defaultNumberField(NumberKind.AREA, 0, ComparableProblem.AREA),
    link: textField(TextKind.LINK, ComparableProblem.LINK),
    observedOn: textField(TextKind.DATE, ComparableProblem.DATE),
    priceInCents: defaultNumberField(NumberKind.AMOUNT, 0, ComparableProblem.PRICE),
    reach: enumField(ComparableReach, COMPARABLE_PROBLEM),
  }),
  (fields) => fields,
);

export const parseDebtRequest: RequestReader<DebtRequest> = requestReader(
  object({
    description: textField(TextKind.DESCRIPTION),
    fineInCents: defaultNumberField(NumberKind.AMOUNT, 0, DebtProblem.AMOUNTS),
    interestInCents: defaultNumberField(NumberKind.AMOUNT, 0, DebtProblem.AMOUNTS),
    kind: enumField(DebtKind, DEBT_PROBLEM),
    payer: enumField(DebtPayer, DEBT_PROBLEM),
    paymentStatus: enumField(DebtPaymentStatus, DEBT_PROBLEM),
    principalInCents: numberField(NumberKind.AMOUNT, DebtProblem.AMOUNTS, DebtProblem.AMOUNTS),
    referenceDate: textField(TextKind.DATE, DebtProblem.REFERENCE_DATE),
    source: textField(TextKind.DESCRIPTION),
    year: optionalNumberField(NumberKind.YEAR, DebtProblem.YEAR),
  }),
  (fields) => fields,
);

export const parseDocumentsRequest: RequestReader<DocumentsRequest> = requestReader(
  object({
    noticeLink: textField(TextKind.LINK),
    propertyRecordLink: textField(TextKind.LINK),
    sourceLink: textField(TextKind.LINK),
  }),
  (fields) => fields,
);

export const parseFieldRequest: RequestReader<FieldRequest> = requestReader(
  object({
    evidence: object(
      {
        evidenceClass: enumField(EvidenceClass, FIELD_PROBLEM),
        source: textField(TextKind.DESCRIPTION),
      },
      FIELD_PROBLEM,
    ),
    field: enumField(LotField, FIELD_PROBLEM),
    value: nullish(
      union(
        [
          numberField(NumberKind.AMOUNT, FieldProblem.VALUE_KIND, FieldProblem.VALUE_OUT_OF_RANGE),
          enumField(SaleType, FieldProblem.VALUE_KIND),
        ],
        FieldProblem.VALUE_KIND,
      ),
      null,
    ),
  }),
  (fields) => ({ ...fields, value: fieldValueOf(fields.field, fields.value) }),
);

export const parseNewLotRequest: RequestReader<NewLotRequest> = requestReader(
  object({
    address: textField(TextKind.LINE),
    appraisalValueInCents: optionalNumberField(NumberKind.AMOUNT),
    bathroomCount: optionalNumberField(NumberKind.COUNT),
    bedroomCount: optionalNumberField(NumberKind.COUNT),
    city: textField(TextKind.LINE),
    description: textField(TextKind.DESCRIPTION),
    floorNumber: optionalNumberField(NumberKind.COUNT, FLOOR_PROBLEM),
    kind: optionalEnumField(PropertyKind),
    link: textField(TextKind.LINK),
    neighborhood: textField(TextKind.LINE),
    parkingSpaceCount: optionalNumberField(NumberKind.COUNT),
    priceInCents: optionalNumberField(NumberKind.AMOUNT),
    privateAreaInSquareDecimeters: optionalNumberField(NumberKind.AREA),
    recordNumber: textField(TextKind.CODE),
    saleType: optionalEnumField(SaleType),
    state: textField(TextKind.STATE, STATE_PROBLEM),
    totalAreaInSquareDecimeters: optionalNumberField(NumberKind.AREA),
  }),
  (fields) => {
    const state = fields.state.toUpperCase();
    if (!statePattern.test(state)) {
      throw new ValidationError([STATE_PROBLEM]);
    }
    return { ...fields, state };
  },
);

export const parseRecordReadingRequest: RequestReader<RecordReadingRequest> = requestReader(
  object({
    appraisalDate: textField(TextKind.DATE, RecordProblem.APPRAISAL_DATE),
    attachmentCount: defaultNumberField(NumberKind.COUNT, 0, RecordProblem.ATTACHMENT_COUNT),
    contractBalanceInCents: optionalNumberField(NumberKind.AMOUNT, RecordProblem.CONTRACT_BALANCE),
    flags: listField(enumField(RecordFlag, BODY_PROBLEM)),
    isDebtorNotified: nullish(boolean(RECORD_READING_PROBLEM), null),
    isDebtorToldOfDates: nullish(boolean(RECORD_READING_PROBLEM), null),
    isMortgageCreditorNotified: nullish(boolean(RECORD_READING_PROBLEM), null),
    noticeKind: optionalEnumField(NoticeKind),
    saleObject: enumField(SaleObject, RECORD_READING_PROBLEM),
    source: textField(TextKind.DESCRIPTION),
  }),
  (fields) => ({
    ...fields,
    appraisalDate: fields.appraisalDate.length === 0 ? null : fields.appraisalDate,
  }),
);

export const parseReviewRequest: RequestReader<ReviewRequest> = requestReader(
  object({
    profession: enumField(Profession, PROFESSION_PROBLEM),
    professionalName: textField(TextKind.NAME),
    registrationNumber: textField(TextKind.CODE),
    reviewedOn: textField(TextKind.DATE, ReviewProblem.REVIEW_DATE),
    scope: textField(TextKind.DESCRIPTION),
    subjects: listField(picklist(allReviewSubjects(), BODY_PROBLEM)),
  }),
  (fields) => fields,
);

export const parseSaleTermsRequest: RequestReader<SaleTermsRequest> = requestReader(
  object({
    auctioneer: textField(TextKind.NAME),
    commissionRule: textField(TextKind.DESCRIPTION),
    declaredDebts: textField(TextKind.DESCRIPTION),
    fgtsAcceptance: enumField(Acceptance, SALE_TERMS_PROBLEM),
    financingAcceptance: enumField(Acceptance, SALE_TERMS_PROBLEM),
    occupancy: enumField(Occupancy, SALE_TERMS_PROBLEM),
    paymentRules: textField(TextKind.DESCRIPTION),
    source: textField(TextKind.DESCRIPTION),
    stages: listField(
      object({
        minimumPriceInCents: optionalNumberField(NumberKind.AMOUNT, SaleTermsProblem.STAGE_PRICE),
        startsAt: textField(TextKind.TIME, SaleTermsProblem.STAGE_TIME),
        startsOn: textField(TextKind.DATE, SaleTermsProblem.STAGE_DATE),
      }),
    ),
  }),
  (fields) => ({
    ...fields,
    stages: fields.stages.flatMap((stage) =>
      stage.startsOn.length === 0
        ? []
        : [{ ...stage, startsAt: stage.startsAt.length === 0 ? null : stage.startsAt }],
    ),
  }),
);

function fieldValueOf(lotField: LotField, value: number | SaleType | null): LotFieldValue {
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
      return countValueOf(value);
    case LotField.SALE_TYPE:
      return saleTypeValueOf(value);
  }
}

function countValueOf(value: number | SaleType): number {
  if (typeof value !== 'number') {
    throw new ValidationError([FieldProblem.VALUE_KIND]);
  }
  return value;
}

function saleTypeValueOf(value: number | SaleType): SaleType {
  if (typeof value === 'number') {
    throw new ValidationError([FieldProblem.VALUE_KIND]);
  }
  return value;
}
