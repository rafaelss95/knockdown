import type { Evidence } from "#source/domain/evidence.ts";
import type { Lot, LotFieldValue } from "#source/domain/lot.ts";
import { EvidenceClass, evidenceProblem } from "#source/domain/evidence.ts";
import { LotField, lotFieldValue } from "#source/domain/lot.ts";

export enum FieldProblem {
  CLASS_WITHOUT_VALUE = "class-without-value",
  VALUE_KIND = "value-kind",
  VALUE_OUT_OF_RANGE = "value-out-of-range",
  VALUE_WITHOUT_CLASS = "value-without-class",
}

const MAXIMUM_DISCOUNT_IN_BASIS_POINTS = 10_000;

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
  if (value != null && (field === LotField.SALE_TYPE) !== (typeof value === "string")) {
    problems.push(FieldProblem.VALUE_KIND);
  }
  if (typeof value === "number" && (value < 0 || isDiscountAboveWhole(field, value))) {
    problems.push(FieldProblem.VALUE_OUT_OF_RANGE);
  }
  return problems;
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
    value,
  };
}

function isDiscountAboveWhole(field: LotField, value: number): boolean {
  return field === LotField.DISCOUNT && value > MAXIMUM_DISCOUNT_IN_BASIS_POINTS;
}

export type FieldVersion = {
  authorName: string;
  createdAt: string;
  evidence: Evidence;
  field: LotField;
  value: LotFieldValue;
};

export type ReportedVersion = {
  authorName: string;
  changedFields: readonly LotField[];
  createdAt: string;
  lot: Lot;
  origin: string;
};
