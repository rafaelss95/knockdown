import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { repositoryRoot } from '#tests/repository-root';

const internalReference = /\b(?:FR|NFR|D)-\d+\b|§\d/u;
const visibleTextPattern =
  /(?:name:\s*|(?:factRow|panelSection|section)\(\s*|(?:chooseOption|chooseSuggestion|figureValue)\([^,()]+(?:\([^()]*\))?,\s*|By(?:LabelText|PlaceholderText|Text|Title)\(\s*|toHave(?:AccessibleDescription|AccessibleName|TextContent)\(\s*|open(?:Alert)?Dialog\([^,()]+,\s*(?:[^,()]+,\s*)?)'(?<literal>(?:[^'\\\n]|\\.)*)'/gu;

function clientText(): string {
  const folder = join(repositoryRoot(), 'source', 'client');
  const texts: string[] = [];
  for (const name of readdirSync(folder, { encoding: 'utf8', recursive: true })) {
    if (!/\.tsx?$/u.test(name)) {
      continue;
    }
    texts.push(readFileSync(join(folder, name), 'utf8'));
  }
  return texts.join('\n');
}

test('uses every text of the copy somewhere in the app', () => {
  const text = clientText();
  const idle = Object.keys(copy).filter(
    (key) => !new RegExp(`\\bcopy\\.${key}\\b`, 'u').test(text),
  );
  expect(idle).toEqual([]);
});

test('names the visible text of the tests through the copy', () => {
  const texts = new Set<string>(Object.values(copy));
  const folder = join(repositoryRoot(), 'tests', 'client');
  const found: string[] = [];
  for (const name of readdirSync(folder, { encoding: 'utf8' })) {
    if (!/\.test\.tsx?$/u.test(name)) {
      continue;
    }
    const text = readFileSync(join(folder, name), 'utf8');
    for (const match of text.matchAll(visibleTextPattern)) {
      const literal = match.groups?.['literal'] ?? '';
      if (texts.has(literal)) {
        found.push(`${name}: ${literal}`);
      }
    }
  }
  expect(found).toEqual([]);
});

test('keeps internal decision references out of the visible text', () => {
  const text = readFileSync(join(repositoryRoot(), 'source/client/copy.ts'), 'utf8');
  const lines = text.split('\n').filter((line) => internalReference.test(line));
  expect(lines).toEqual([]);
});
