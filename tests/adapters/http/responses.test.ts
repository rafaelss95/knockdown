import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { jsonResponse } from '#source/adapters/http/responses';
import { repositoryRoot } from '#tests/repository-root';

const HEADER_LINE_PATTERN = /^\s+([A-Za-z-]+): (.+)$/u;

function staticFileHeaders(path: string): ReadonlyMap<string, string> {
  const file = readFileSync(join(repositoryRoot(), 'source/client/public/_headers'), 'utf8');
  const text = file.split(/^(?=\/)/mu).find((rule) => rule.startsWith(`${path}\n`)) ?? '';
  const headers = new Map<string, string>();
  for (const line of text.split('\n')) {
    const match = HEADER_LINE_PATTERN.exec(line);
    if (match == null) {
      continue;
    }
    const [, name = '', value = ''] = match;
    headers.set(name.toLowerCase(), value);
  }
  return headers;
}

test('sends the app with the same security headers as the API', () => {
  const apiHeaders = jsonResponse({}).headers;
  const headers = staticFileHeaders('/*');
  expect([...headers.keys()]).toStrictEqual([
    'content-security-policy',
    'referrer-policy',
    'x-content-type-options',
    'x-frame-options',
  ]);
  for (const [name, value] of headers) {
    expect(value).toBe(apiHeaders.get(name));
  }
});
