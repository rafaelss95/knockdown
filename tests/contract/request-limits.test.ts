import { array, maxLength, number, object, pipe, string, unknown } from 'valibot';
import { expect, test } from 'vitest';
import { limitGaps } from '#source/contract/request-limits';
import { requestParsers } from '#source/contract/request-parsers';
import { schemasOf } from '#tests/support/parser-schemas';

test('limits every field of every request by its kind', () => {
  const gaps = Object.entries(requestParsers).flatMap(([name, parser]) =>
    schemasOf(parser).flatMap((schema) => limitGaps(schema, name)),
  );
  expect(gaps).toStrictEqual([]);
});

test('reads every request through a schema but the empty and the file ones', () => {
  expect(namesWithoutSchema()).toStrictEqual(['parseEmptyRequest', 'parseFileRequest']);
});

test('names each field that has no limit', () => {
  const shortText = pipe(string(), maxLength(1));
  const textList = array(string());
  const schema = object({
    count: number(),
    names: pipe(textList, maxLength(1)),
    note: string(),
    tags: array(shortText),
    whatever: unknown(),
  });
  expect(limitGaps(schema, 'request')).toStrictEqual([
    'request.count has no range',
    'request.names[] has no maximum length',
    'request.note has no maximum length',
    'request.tags has no maximum item count',
    'request.whatever is a unknown that the limit check does not know',
  ]);
});

function namesWithoutSchema(): ReadonlyArray<string> {
  return Object.entries(requestParsers).flatMap(([name, parser]) =>
    'schema' in parser ? [] : [name],
  );
}
