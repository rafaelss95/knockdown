import type { CaixaList, RejectedRow } from "#source/adapters/caixa/caixa-list.ts";
import type { JsonBody } from "#source/adapters/http/api/json-body.ts";
import type { ImportSummary, ListReport } from "#source/application/list-import.ts";
import type { ImportPartRequest, ImportPartView } from "#source/contract/api.ts";
import { RowProblem } from "#source/adapters/caixa/caixa-list.ts";
import {
  bodyEnum,
  bodyInteger,
  bodyObjects,
  bodyText,
  bodyTexts,
} from "#source/adapters/http/api/json-body.ts";
import { parseWholeNumber } from "#source/adapters/http/format.ts";
import { enumValue, formText } from "#source/adapters/http/forms.ts";
import { ValidationError } from "#source/application/validation-error.ts";

export const HEAD_LINE_COUNT = 20;
export const PART_LINE_COUNT = 100;
const MAXIMUM_PART_LINE_COUNT = 200;
const MAXIMUM_LINE_LENGTH = 5000;
const MAXIMUM_PART_BODY_LENGTH = 1_200_000;
const MAXIMUM_ORIGIN_LENGTH = 255;
const PART_PROBLEM = "list-part";
const REPORT_PROBLEM = "list-report";

export enum FinishField {
  CHANGED = "changed",
  CREATED = "created",
  LISTED = "listed",
  ORIGIN = "origin",
  REJECTED = "rejected",
  SKIPPED = "skipped",
  STATES = "states",
  UNCHANGED = "unchanged",
}

export function listPartFrom(body: string): ImportPartRequest {
  if (body.length > MAXIMUM_PART_BODY_LENGTH) {
    throw new ValidationError([PART_PROBLEM]);
  }
  const values = new Map(Object.entries(parsedObject(body)));
  const firstLineNumber = values.get("firstLineNumber");
  const head = textLines(values.get("head"), HEAD_LINE_COUNT);
  const lines = textLines(values.get("lines"), MAXIMUM_PART_LINE_COUNT);
  const origin = originFrom(values.get("origin"));
  if (
    typeof firstLineNumber !== "number" ||
    !Number.isSafeInteger(firstLineNumber) ||
    firstLineNumber < 1 ||
    head == null ||
    lines == null ||
    origin == null
  ) {
    throw new ValidationError([PART_PROBLEM]);
  }
  return { firstLineNumber, head, lines, origin };
}

export function partResult(list: CaixaList, summary: ImportSummary): ImportPartView {
  return {
    changed: summary.changed,
    created: summary.created,
    listedIdentifiers: list.lots.map((lot) => lot.sourceIdentifier),
    problem: list.problem,
    rejectedRows: list.rejectedRows,
    skipped: summary.skipped,
    states: [...new Set(list.lots.map((lot) => lot.state))],
    unchanged: summary.unchanged,
  };
}

export function finishedListFrom(form: FormData): FinishedList {
  return checkedList({
    counts: {
      changed: parseWholeNumber(formText(form, FinishField.CHANGED)),
      created: parseWholeNumber(formText(form, FinishField.CREATED)),
      skipped: parseWholeNumber(formText(form, FinishField.SKIPPED)),
      unchanged: parseWholeNumber(formText(form, FinishField.UNCHANGED)),
    },
    listedIdentifiers: tokens(form, FinishField.LISTED),
    origin: originFrom(formText(form, FinishField.ORIGIN)),
    rejectedRows: tokens(form, FinishField.REJECTED).map((token) => rejectedRowFrom(token)),
    states: tokens(form, FinishField.STATES),
  });
}

export function finishedListFromJson(body: JsonBody): FinishedList {
  const rejectedRows: RejectedRow[] = [];
  for (const row of bodyObjects(body, "rejectedRows")) {
    const lineNumber = bodyInteger(row, "lineNumber");
    const problem = bodyEnum(row, "problem", Object.values(RowProblem));
    if (lineNumber == null || lineNumber < 1 || problem == null) {
      throw new ValidationError([REPORT_PROBLEM]);
    }
    rejectedRows.push({ lineNumber, problem });
  }
  return checkedList({
    counts: {
      changed: bodyInteger(body, "changed"),
      created: bodyInteger(body, "created"),
      skipped: bodyInteger(body, "skipped"),
      unchanged: bodyInteger(body, "unchanged"),
    },
    listedIdentifiers: bodyTexts(body, "listedIdentifiers"),
    origin: originFrom(bodyText(body, "origin")),
    rejectedRows,
    states: bodyTexts(body, "states"),
  });
}

function checkedList(list: SubmittedList): FinishedList {
  const { changed, created, skipped, unchanged } = list.counts;
  if (
    list.origin == null ||
    !list.listedIdentifiers.every((identifier) => /^\d{1,40}$/u.test(identifier)) ||
    !list.states.every((state) => /^[A-Z]{2}$/u.test(state)) ||
    changed == null ||
    created == null ||
    skipped == null ||
    unchanged == null ||
    Math.min(changed, created, skipped, unchanged) < 0
  ) {
    throw new ValidationError([REPORT_PROBLEM]);
  }
  const report: ListReport = {
    listedIdentifiers: list.listedIdentifiers,
    origin: list.origin,
    rejectedRowCount: list.rejectedRows.length,
    states: list.states,
    summary: { changed, created, delisted: 0, skipped, unchanged },
  };
  return { rejectedRows: list.rejectedRows, report };
}

function parsedObject(body: string): object {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new ValidationError([PART_PROBLEM]);
  }
  if (typeof parsed !== "object" || parsed == null || Array.isArray(parsed)) {
    throw new ValidationError([PART_PROBLEM]);
  }
  return parsed;
}

function textLines(value: unknown, maximumCount: number): string[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > maximumCount) {
    return null;
  }
  const lines: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || item.length > MAXIMUM_LINE_LENGTH) {
      return null;
    }
    lines.push(item);
  }
  return lines;
}

function originFrom(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const origin = value.trim();
  return origin.length === 0 || origin.length > MAXIMUM_ORIGIN_LENGTH ? null : origin;
}

function tokens(form: FormData, field: FinishField): string[] {
  return formText(form, field)
    .split(" ")
    .filter((token) => token.length > 0);
}

function rejectedRowFrom(token: string): RejectedRow {
  const match = /^(\d{1,9}):([a-z-]+)$/u.exec(token);
  if (match == null) {
    throw new ValidationError([REPORT_PROBLEM]);
  }
  const [, lineText, problemText] = match;
  const lineNumber = Number(lineText ?? "");
  const problem = enumValue(Object.values(RowProblem), problemText ?? "");
  if (problem == null || lineNumber < 1) {
    throw new ValidationError([REPORT_PROBLEM]);
  }
  return { lineNumber, problem };
}

type FinishedList = {
  rejectedRows: readonly RejectedRow[];
  report: ListReport;
};

type PartCounts = {
  changed: number | null;
  created: number | null;
  skipped: number | null;
  unchanged: number | null;
};

type SubmittedList = {
  counts: PartCounts;
  listedIdentifiers: readonly string[];
  origin: string | null;
  rejectedRows: readonly RejectedRow[];
  states: readonly string[];
};
