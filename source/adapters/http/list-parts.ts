import type { CaixaList, RejectedRow } from '#source/adapters/caixa/caixa-list';
import type { ImportSummary, ListReport } from '#source/application/list-import';
import type { ImportPartRequest, ImportPartView } from '#source/contract/api';
import type { JsonBody } from '#source/contract/request-body';
import { ValidationError } from '#source/application/validation-error';
import { HEAD_LINE_COUNT, RowProblem } from '#source/contract/list-import';
import {
  bodyEnum,
  bodyInteger,
  bodyObjects,
  bodyText,
  bodyTexts,
} from '#source/contract/request-body';

const MAXIMUM_PART_LINE_COUNT = 200;
const MAXIMUM_LINE_LENGTH = 5000;
const MAXIMUM_PART_BODY_LENGTH = 1_200_000;
const MAXIMUM_ORIGIN_LENGTH = 255;
const MAXIMUM_LISTED_COUNT = 50_000;
const STATE_COUNT = 27;
const FILE_ID_PATTERN = /^[\w-]{0,64}$/u;
const IDENTIFIER_PATTERN = /^\d{1,40}$/u;
const STATE_PATTERN = /^[A-Z]{2}$/u;
const PART_PROBLEM = 'list-part';
const REPORT_PROBLEM = 'list-report';

export function listPartFrom(body: string): ImportPartRequest {
  if (body.length > MAXIMUM_PART_BODY_LENGTH) {
    throw new ValidationError([PART_PROBLEM]);
  }
  const values = new Map<string, unknown>(Object.entries(parsedObject(body)));
  const firstLineNumber = lineNumberFrom(values.get('firstLineNumber'));
  const headLines = textLines(values.get('headLines'), HEAD_LINE_COUNT);
  const lines = textLines(values.get('lines'), MAXIMUM_PART_LINE_COUNT);
  const origin = originFrom(values.get('origin'));
  if (firstLineNumber == null || headLines == null || lines == null || origin == null) {
    throw new ValidationError([PART_PROBLEM]);
  }
  return { firstLineNumber, headLines, lines, origin };
}

function lineNumberFrom(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 ? value : null;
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

export function finishedListFromJson(body: JsonBody): FinishedList {
  const rejectedRows: RejectedRow[] = [];
  for (const row of bodyObjects(body, 'rejectedRows')) {
    const lineNumber = bodyInteger(row, 'lineNumber');
    const problem = bodyEnum(row, 'problem', Object.values(RowProblem));
    if (lineNumber == null || lineNumber < 1 || problem == null) {
      throw new ValidationError([REPORT_PROBLEM]);
    }
    rejectedRows.push({ lineNumber, problem });
  }
  return checkedList({
    counts: {
      changed: bodyInteger(body, 'changed'),
      created: bodyInteger(body, 'created'),
      skipped: bodyInteger(body, 'skipped'),
      unchanged: bodyInteger(body, 'unchanged'),
    },
    fileId: bodyText(body, 'fileId'),
    listedIdentifiers: bodyTexts(body, 'listedIdentifiers'),
    origin: originFrom(bodyText(body, 'origin')),
    rejectedRows,
    states: bodyTexts(body, 'states'),
  });
}

function checkedList(list: SubmittedList): FinishedList {
  const counts = checkedCounts(list.counts);
  if (list.origin == null || counts == null || !isListWithinLimits(list)) {
    throw new ValidationError([REPORT_PROBLEM]);
  }
  const report: ListReport = {
    fileId: list.fileId,
    listedIdentifiers: list.listedIdentifiers,
    origin: list.origin,
    rejectedRowCount: list.rejectedRows.length,
    states: list.states,
    summary: { ...counts, delisted: 0 },
  };
  return { rejectedRows: list.rejectedRows, report };
}

function checkedCounts(counts: PartCounts): ListCounts | null {
  const { changed, created, skipped, unchanged } = counts;
  if (changed == null || created == null || skipped == null || unchanged == null) {
    return null;
  }
  const lowest = Math.min(changed, created, skipped, unchanged);
  return lowest < 0 ? null : { changed, created, skipped, unchanged };
}

function isListWithinLimits(list: SubmittedList): boolean {
  const isSmall =
    list.listedIdentifiers.length <= MAXIMUM_LISTED_COUNT &&
    list.rejectedRows.length <= MAXIMUM_LISTED_COUNT &&
    list.states.length <= STATE_COUNT;
  return (
    isSmall &&
    FILE_ID_PATTERN.test(list.fileId) &&
    list.listedIdentifiers.every((identifier) => IDENTIFIER_PATTERN.test(identifier)) &&
    list.states.every((state) => STATE_PATTERN.test(state))
  );
}

function parsedObject(body: string): object {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new ValidationError([PART_PROBLEM]);
  }
  if (typeof parsed !== 'object' || parsed == null || Array.isArray(parsed)) {
    throw new ValidationError([PART_PROBLEM]);
  }
  return parsed;
}

function textLines(value: unknown, maximumCount: number): ReadonlyArray<string> | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > maximumCount) {
    return null;
  }
  const lines: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || item.length > MAXIMUM_LINE_LENGTH) {
      return null;
    }
    lines.push(item);
  }
  return lines;
}

function originFrom(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const origin = value.trim();
  return origin.length === 0 || origin.length > MAXIMUM_ORIGIN_LENGTH ? null : origin;
}

type FinishedList = { rejectedRows: ReadonlyArray<RejectedRow>; report: ListReport };

type ListCounts = Omit<ImportSummary, 'delisted'>;

type PartCounts = {
  changed: number | null;
  created: number | null;
  skipped: number | null;
  unchanged: number | null;
};

type SubmittedList = {
  counts: PartCounts;
  fileId: string;
  listedIdentifiers: ReadonlyArray<string>;
  origin: string | null;
  rejectedRows: ReadonlyArray<RejectedRow>;
  states: ReadonlyArray<string>;
};
