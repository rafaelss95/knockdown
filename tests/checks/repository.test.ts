import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { commitTypeTokens } from '#source/checks/commit-type';
import { repositoryRoot } from '#tests/repository-root';

const LIST_MARKER_LENGTH = 2;

test('keeps the commit type list aligned with the enum', () => {
  const readme = readFileSync(join(repositoryRoot(), 'README.md'), 'utf8');
  const start = readme.indexOf('<!-- sort:commit-types -->');
  const end = readme.indexOf('<!-- /sort:commit-types -->');
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  const items = readme
    .slice(start, end)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(LIST_MARKER_LENGTH).trim());
  expect(items).toStrictEqual([...commitTypeTokens()].toSorted());
});

test('does not name chore in the written rules', () => {
  for (const relativePath of [
    'README.md',
    'docs/coding-standards.md',
    '.github/pull_request_template.md',
  ]) {
    const text = readFileSync(join(repositoryRoot(), relativePath), 'utf8');
    expect(text).not.toContain('chore');
  }
});

test('keeps the standards free of an em dash or a semicolon', () => {
  for (const relativePath of ['AGENTS.md', 'README.md', 'docs/coding-standards.md']) {
    const text = readFileSync(join(repositoryRoot(), relativePath), 'utf8');
    expect(text).not.toContain('—');
    expect(text).not.toContain(';');
  }
  const standards = readFileSync(join(repositoryRoot(), 'docs/coding-standards.md'), 'utf8');
  expect(standards).toContain('source/client/copy.ts');
});
