import type { InferOutput } from 'valibot';
import {
  array,
  boolean,
  enum_,
  literal,
  nullable,
  number,
  object,
  pipe,
  readonly,
  string,
  union,
} from 'valibot';
import type { Evidence } from '#source/domain/evidence';
import type { NumberLimit } from '#source/domain/field-limits';
import type { Lot, LotFieldValue } from '#source/domain/lot';
import { SaleType } from '#source/domain/diligence';
import { EvidenceClass, evidenceProblem, evidenceSchema } from '#source/domain/evidence';
import { NumberKind, numberLimits } from '#source/domain/field-limits';
import { isFloorNumber, LotField, lotFieldValue } from '#source/domain/lot';

export enum FieldProblem {
  CLASS_WITHOUT_VALUE = 'class-without-value',
  VALUE_KIND = 'value-kind',
  VALUE_OUT_OF_RANGE = 'value-out-of-range',
  VALUE_WITHOUT_CLASS = 'value-without-class',
}

export function fieldProblems(field: LotField, value: LotFieldValue, evidence: Evidence): string[] {
  const problems: string[] = [];
  const evidenceIssue = evidenceProblem(evidence);
  if (evidenceIssue != null) {
    problems.push(evidenceIssue);
  }
  const isMissing = evidence.evidenceClass === EvidenceClass.MISSING;
  if (value == null && !isMissing) {
    problems.push(FieldProblem.CLASS_WITHOUT_VALUE);
  }
  if (value != null && isMissing) {
    problems.push(FieldProblem.VALUE_WITHOUT_CLASS);
  }
  if (value != null && (field === LotField.SALE_TYPE) !== (typeof value === 'string')) {
    problems.push(FieldProblem.VALUE_KIND);
  }
  if (typeof value === 'number' && (value < 0 || isOutOfRange(field, value))) {
    problems.push(FieldProblem.VALUE_OUT_OF_RANGE);
  }
  return problems;
}

export function fieldViews(
  reported: readonly ReportedVersion[],
  recorded: readonly FieldVersion[],
): FieldView[] {
  return Object.values(LotField).map((field) => {
    const history = fieldHistory(field, reported, recorded);
    const confirmation = latestConfirmation(history);
    return {
      current: confirmation ?? history.at(-1) ?? null,
      field,
      hasConflict:
        confirmation != null &&
        history.some(
          (entry) =>
            entry.isFromList &&
            entry.createdAt > confirmation.createdAt &&
            entry.value !== confirmation.value,
        ),
      history,
    };
  });
}

export function confirmedFields(recorded: readonly FieldVersion[]): LotField[] {
  return Object.values(LotField).filter(
    (field) =>
      recorded.findLast((entry) => entry.field === field)?.evidence.evidenceClass ===
      EvidenceClass.CONFIRMED,
  );
}

export function conflictingFields(views: readonly FieldView[]): LotField[] {
  const fields: LotField[] = [];
  for (const view of views) {
    if (!view.hasConflict) {
      continue;
    }
    fields.push(view.field);
  }
  return fields;
}

export function fieldHistory(
  field: LotField,
  reported: readonly ReportedVersion[],
  recorded: readonly FieldVersion[],
): FieldVersion[] {
  const history: FieldVersion[] = [];
  for (const [index, version] of reported.entries()) {
    if (index > 0 && !version.changedFields.includes(field)) {
      continue;
    }
    history.push(reportedValue(field, version));
  }
  for (const entry of recorded) {
    if (entry.field !== field) {
      continue;
    }
    history.push(entry);
  }
  return history.toSorted((one, other) => one.createdAt.localeCompare(other.createdAt));
}

function latestConfirmation(history: readonly FieldVersion[]): FieldVersion | null {
  const latest = history.findLast((entry) => !entry.isFromList) ?? null;
  if (latest == null) {
    return null;
  }
  switch (latest.evidence.evidenceClass) {
    case EvidenceClass.CONFIRMED:
      return latest;
    case EvidenceClass.HYPOTHESIS:
    case EvidenceClass.MISSING:
    case EvidenceClass.REPORTED:
      return null;
  }
}

function reportedValue(field: LotField, version: ReportedVersion): FieldVersion {
  const value = lotFieldValue(version.lot, field);
  return {
    authorName: version.authorName,
    createdAt: version.createdAt,
    evidence: {
      evidenceClass: value == null ? EvidenceClass.MISSING : EvidenceClass.REPORTED,
      source: version.origin,
    },
    field,
    isFromList: true,
    value,
  };
}

function isOutOfRange(field: LotField, value: number): boolean {
  if (!Number.isSafeInteger(value)) {
    return true;
  }
  switch (field) {
    case LotField.APPRAISAL_VALUE:
    case LotField.PRICE:
      return isOutside(value, numberLimits[NumberKind.AMOUNT]);
    case LotField.BATHROOMS:
      return isOutside(value, numberLimits[NumberKind.COUNT]);
    case LotField.DISCOUNT:
      return isOutside(value, numberLimits[NumberKind.PERCENTAGE]);
    case LotField.ELEVATOR:
      return value < 0 || value > 1;
    case LotField.FLOOR:
      return !isFloorNumber(value);
    case LotField.PRIVATE_AREA:
    case LotField.TOTAL_AREA:
      return isOutside(value, numberLimits[NumberKind.AREA]);
    case LotField.SALE_TYPE:
      return false;
  }
}

function isOutside(value: number, limit: NumberLimit): boolean {
  return value < limit.minimum || value > limit.maximum;
}

const fieldVersionSchema = object({
  authorName: string(),
  createdAt: string(),
  evidence: evidenceSchema,
  field: enum_(LotField),
  isFromList: boolean(),
  value: nullable(
    union([
      number(),
      literal(SaleType.DIRECT_SALE),
      literal(SaleType.EXTRAJUDICIAL),
      literal(SaleType.ISOLATED_PRODUCTIVE_UNIT),
      literal(SaleType.JUDICIAL),
      literal(SaleType.OPEN_BIDDING),
    ]),
  ),
});
export const fieldViewSchema = object({
  current: nullable(fieldVersionSchema),
  field: enum_(LotField),
  hasConflict: boolean(),
  history: pipe(array(fieldVersionSchema), readonly()),
});

export type ReportedVersion = {
  authorName: string;
  changedFields: readonly LotField[];
  createdAt: string;
  lot: Lot;
  origin: string;
};

export type FieldVersion = InferOutput<typeof fieldVersionSchema>;

export type FieldView = InferOutput<typeof fieldViewSchema>;
