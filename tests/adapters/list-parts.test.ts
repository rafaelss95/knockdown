import { expect, test } from 'vitest';
import type { JsonBody } from '#source/contract/request-body';
import { jsonValue } from '#source/adapters/http/api/json-body';
import { finishedListFromJson, listPartFrom, partResult } from '#source/adapters/http/list-parts';
import { ValidationError } from '#source/application/validation-error';
import { HEAD_LINE_COUNT, ListProblem, RowProblem } from '#source/contract/list-import';
import { bodyOf } from '#source/contract/request-body';
import { sampleLot } from '#tests/support/ports';

const MAXIMUM_LISTED_COUNT = 50_000;
const STATE_COUNT = 27;
const LATER_LINE_NUMBER = 41;
const REJECTED_LINE_NUMBER = 8;
const TOO_MANY_LINE_COUNT = 201;
const TOO_LONG_LINE_LENGTH = 5001;
const TOO_LONG_BODY_LENGTH = 1_200_001;
const TOO_LONG_ORIGIN_LENGTH = 256;
const CREATED_COUNT = 3;
const UNCHANGED_COUNT = 2;

function partBody(overrides: Readonly<Record<string, unknown>> = {}): string {
  return JSON.stringify({
    firstLineNumber: LATER_LINE_NUMBER,
    head: ['header'],
    lines: ['row'],
    origin: ' list.csv ',
    ...overrides,
  });
}

async function finishBody(overrides: Readonly<Record<string, unknown>> = {}): Promise<JsonBody> {
  return bodyOf(
    await jsonValue(
      new Request('http://localhost', {
        body: JSON.stringify({
          changed: 1,
          created: CREATED_COUNT,
          fileId: 'id-7',
          listedIdentifiers: ['1000000000001', '1000000000002'],
          origin: 'list.csv',
          rejectedRows: [{ lineNumber: REJECTED_LINE_NUMBER, problem: 'missing-identifier' }],
          skipped: 0,
          states: ['TO'],
          unchanged: UNCHANGED_COUNT,
          ...overrides,
        }),
        method: 'POST',
      }),
    ),
  );
}

test('reads a part sent by the browser module', () => {
  expect(listPartFrom(partBody())).toEqual({
    firstLineNumber: LATER_LINE_NUMBER,
    head: ['header'],
    lines: ['row'],
    origin: 'list.csv',
  });
});

test('refuses a part that the browser module would never send', () => {
  const bodies = [
    'not json',
    '[]',
    'null',
    partBody({ firstLineNumber: 0 }),
    partBody({ firstLineNumber: 1.5 }),
    partBody({ firstLineNumber: '1' }),
    partBody({ head: [] }),
    partBody({ head: Array.from({ length: HEAD_LINE_COUNT + 1 }, () => 'line') }),
    partBody({ lines: Array.from({ length: TOO_MANY_LINE_COUNT }, () => 'line') }),
    partBody({ lines: ['a'.repeat(TOO_LONG_LINE_LENGTH)] }),
    partBody({ lines: [1] }),
    partBody({ lines: 'row' }),
    partBody({ origin: ' ' }),
    partBody({ origin: 'a'.repeat(TOO_LONG_ORIGIN_LENGTH) }),
    partBody({ origin: null }),
    ' '.repeat(TOO_LONG_BODY_LENGTH),
  ];
  for (const body of bodies) {
    expect(() => listPartFrom(body)).toThrow(ValidationError);
  }
});

test('answers a part with its counts, identifiers, states, and rejected rows', () => {
  const rejectedRows = [{ lineNumber: REJECTED_LINE_NUMBER, problem: RowProblem.INVALID_STATE }];
  const list = {
    lots: [
      sampleLot(),
      sampleLot({ sourceIdentifier: '2000000000002', state: 'PI' }),
      sampleLot({ sourceIdentifier: '2000000000003' }),
    ],
    problem: null,
    rejectedRows,
  };
  const summary = { changed: 0, created: CREATED_COUNT, delisted: 0, skipped: 0, unchanged: 0 };
  expect(partResult(list, summary)).toEqual({
    changed: 0,
    created: CREATED_COUNT,
    listedIdentifiers: ['1000000000001', '2000000000002', '2000000000003'],
    problem: null,
    rejectedRows,
    skipped: 0,
    states: ['TO', 'PI'],
    unchanged: 0,
  });
  const foreign = { lots: [], problem: ListProblem.MISSING_HEADER, rejectedRows: [] };
  expect(partResult(foreign, { ...summary, created: 0 })).toMatchObject({
    listedIdentifiers: [],
    problem: ListProblem.MISSING_HEADER,
  });
});

test('refuses an end of import with more states or lines than a list can have', async () => {
  const tooManyStates = await finishBody({
    states: Array.from({ length: STATE_COUNT + 1 }, () => 'TO'),
  });
  expect(() => finishedListFromJson(tooManyStates)).toThrow(ValidationError);
  const tooManyLines = await finishBody({
    listedIdentifiers: Array.from({ length: MAXIMUM_LISTED_COUNT + 1 }, () => '1'),
  });
  expect(() => finishedListFromJson(tooManyLines)).toThrow(ValidationError);
});

test('reads the summary the app sends at the end of an import', async () => {
  expect(finishedListFromJson(await finishBody())).toEqual({
    rejectedRows: [{ lineNumber: REJECTED_LINE_NUMBER, problem: RowProblem.MISSING_IDENTIFIER }],
    report: {
      fileId: 'id-7',
      listedIdentifiers: ['1000000000001', '1000000000002'],
      origin: 'list.csv',
      rejectedRowCount: 1,
      states: ['TO'],
      summary: {
        changed: 1,
        created: CREATED_COUNT,
        delisted: 0,
        skipped: 0,
        unchanged: UNCHANGED_COUNT,
      },
    },
  });
  const empty = await finishBody({
    fileId: null,
    listedIdentifiers: [],
    rejectedRows: [],
    states: [],
  });
  expect(finishedListFromJson(empty).report).toMatchObject({
    fileId: '',
    listedIdentifiers: [],
    rejectedRowCount: 0,
    states: [],
  });
});

test('refuses a summary that the app would never send', async () => {
  const overrides = [
    { origin: '' },
    { fileId: 'not an id' },
    { listedIdentifiers: ['10000a'] },
    { states: ['Tocantins'] },
    { rejectedRows: [{ lineNumber: REJECTED_LINE_NUMBER, problem: 'unknown' }] },
    { rejectedRows: [{ lineNumber: 0, problem: 'missing-identifier' }] },
    { created: null },
    { changed: -1 },
  ];
  for (const override of overrides) {
    const body = await finishBody(override);
    expect(() => finishedListFromJson(body)).toThrow(ValidationError);
  }
});
