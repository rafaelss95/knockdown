import { array, object, string } from 'valibot';
import { expect, test, vi } from 'vitest';
import { noop } from '#source/client/design-system/noop';
import { ImportEnd, importListInParts } from '#source/client/list-import-job';
import { jsonBody } from '#tests/support/api-client';

const PART_ANSWER = {
  changed: 0,
  created: 1,
  listedIdentifiers: ['1'],
  problem: null,
  rejectedRows: [],
  skipped: 0,
  states: ['TO'],
  unchanged: 0,
};
const FINISHED_SUMMARY = { changed: 0, created: 4, delisted: 0, skipped: 0, unchanged: 0 };
const sentPartSchema = object({ lines: array(string()) });
const LATIN_LINE = 'Imóvel';
const LONG_LIST_LINE_COUNT = 150;
const FIRST_PART_LINE_COUNT = 100;
const SMALLER_PART_LINE_COUNT = 50;
const FIRST_RETRY_DELAY_IN_MILLISECONDS = 1000;

test('sends a smaller part after a failure and reads a list in Latin-1', async () => {
  const sentLineCounts: number[] = [];
  let failureCount = 0;
  vi.stubGlobal('fetch', async (path: string, options: RequestInit) => {
    if (path.endsWith('/import/finish')) {
      return Response.json({ rejectedRows: [], summary: FINISHED_SUMMARY });
    }
    const body = await jsonBody(sentPartSchema, new Response(options.body));
    sentLineCounts.push(body.lines.length);
    if (failureCount === 0) {
      failureCount += 1;
      return Response.json({ problems: ['failed'] }, { status: 500 });
    }
    return Response.json(PART_ANSWER);
  });
  const pauses: number[] = [];
  const lines = Array.from({ length: LONG_LIST_LINE_COUNT }, () => LATIN_LINE);
  const latinBytes = Uint8Array.from(
    lines.join('\n'),
    (character) => character.codePointAt(0) ?? 0,
  );
  const outcome = await importListInParts({
    bytes: latinBytes,
    groupId: 'group',
    onProgress: noop,
    origin: 'list.csv',
    pause: async (milliseconds) => {
      pauses.push(milliseconds);
    },
  });
  expect(outcome.end).toBe(ImportEnd.FINISHED);
  expect(sentLineCounts).toEqual([
    FIRST_PART_LINE_COUNT,
    SMALLER_PART_LINE_COUNT,
    SMALLER_PART_LINE_COUNT,
    SMALLER_PART_LINE_COUNT,
  ]);
  expect(pauses).toEqual([FIRST_RETRY_DELAY_IN_MILLISECONDS]);
});
