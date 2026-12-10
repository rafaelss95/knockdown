import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { repositoryRoot } from '#tests/repository-root.ts';

const internalReference = /\b(?:FR|NFR|D)-\d+\b|§\d/u;

test('keeps internal decision references out of the visible text', () => {
  const text = readFileSync(join(repositoryRoot(), 'source/client/copy.ts'), 'utf8');
  const lines = text.split('\n').filter((line) => internalReference.test(line));
  expect(lines).toEqual([]);
});
