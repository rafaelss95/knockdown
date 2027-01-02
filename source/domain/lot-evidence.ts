import type { InferOutput } from 'valibot';
import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import { boolean, enum_, literal, nullable, number, object, string, union } from 'valibot';
import type { Evidence } from '#source/domain/evidence';
import type { Lot, LotFieldValue } from '#source/domain/lot';
import { SaleType } from '#source/domain/diligence';
import { EvidenceClass, evidenceProblem, evidenceSchema } from '#source/domain/evidence';
import { NumberKind, numberLimits } from '#source/domain/field-limits';
import { listSchema } from '#source/domain/list-schema';
import {
  GROUND_FLOOR_NUMBER,
  LotField,
  lotFieldValue,
  MAXIMUM_FLOOR_NUMBER,
} from '#source/domain/lot';

export enum FieldProblem {
  CLASS_WITHOUT_VALUE = 'class-without-value',
  VALUE_KIND = 'value-kind',
  VALUE_OUT_OF_RANGE = 'value-out-of-range',
  VALUE_WITHOUT_CLASS = 'value-without-class',
}

const fieldLimits: Readonly<Record<LotField, ValueRange | null>> = {
  [LotField.APPRAISAL_VALUE]: numberLimits[NumberKind.AMOUNT],
  [LotField.BATHROOMS]: numberLimits[NumberKind.COUNT],
  [LotField.DISCOUNT]: numberLimits[NumberKind.PERCENTAGE],
  [LotField.ELEVATOR]: { maximum: 1, minimum: 0 },
  [LotField.FLOOR]: { maximum: MAXIMUM_FLOOR_NUMBER, minimum: GROUND_FLOOR_NUMBER },
  [LotField.PRICE]: numberLimits[NumberKind.AMOUNT],
  [LotField.PRIVATE_AREA]: numberLimits[NumberKind.AREA],
  [LotField.SALE_TYPE]: null,
  [LotField.TOTAL_AREA]: numberLimits[NumberKind.AREA],
};

export function fieldProblems(
  field: LotField,
  value: LotFieldValue,
  evidence: Evidence,
): ReadonlyArray<string> {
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
  return [problems, valueProblems(field, value)].flat();
}

function valueProblems(field: LotField, value: LotFieldValue): ReadonlyArray<FieldProblem> {
  const problems: FieldProblem[] = [];
  if (value != null && (field === LotField.SALE_TYPE) !== (typeof value === 'string')) {
    problems.push(FieldProblem.VALUE_KIND);
  }
  if (typeof value === 'number' && (value < 0 || isOutOfRange(field, value))) {
    problems.push(FieldProblem.VALUE_OUT_OF_RANGE);
  }
  return problems;
}

export function fieldViews(
  reported: ReadonlyArray<ReportedVersion>,
  recorded: ReadonlyArray<FieldVersion>,
): ReadonlyArray<FieldView> {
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
            instantFrom(entry.createdAt) > instantFrom(confirmation.createdAt) &&
            entry.value !== confirmation.value,
        ),
      history,
    };
  });
}

export function confirmedFields(recorded: ReadonlyArray<FieldVersion>): ReadonlyArray<LotField> {
  return Object.values(LotField).filter(
    (field) =>
      recorded.findLast((entry) => entry.field === field)?.evidence.evidenceClass ===
      EvidenceClass.CONFIRMED,
  );
}

export function conflictingFields(views: ReadonlyArray<FieldView>): ReadonlyArray<LotField> {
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
  reported: ReadonlyArray<ReportedVersion>,
  recorded: ReadonlyArray<FieldVersion>,
): ReadonlyArray<FieldVersion> {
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

function latestConfirmation(history: ReadonlyArray<FieldVersion>): FieldVersion | null {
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
  const limit = fieldLimits[field];
  return limit != null && (value < limit.minimum || value > limit.maximum);
}

const fieldValueSchema = union([
  number(),
  literal(SaleType.DIRECT_SALE),
  literal(SaleType.EXTRAJUDICIAL),
  literal(SaleType.ISOLATED_PRODUCTIVE_UNIT),
  literal(SaleType.JUDICIAL),
  literal(SaleType.OPEN_BIDDING),
]);
const fieldVersionSchema = object({
  authorName: string(),
  createdAt: string(),
  evidence: evidenceSchema,
  field: enum_(LotField),
  isFromList: boolean(),
  value: nullable(fieldValueSchema),
});
export const fieldViewSchema = object({
  current: nullable(fieldVersionSchema),
  field: enum_(LotField),
  hasConflict: boolean(),
  history: listSchema(fieldVersionSchema),
});

export type FieldVersion = InferOutput<typeof fieldVersionSchema>;

export type FieldView = InferOutput<typeof fieldViewSchema>;

export type ReportedVersion = {
  authorName: string;
  changedFields: ReadonlyArray<LotField>;
  createdAt: string;
  lot: Lot;
  origin: string;
};

type ValueRange = { maximum: number; minimum: number };
