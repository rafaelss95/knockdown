import { expect, test } from 'vitest';
import { commitMessageProblems } from '#source/checks/commit-message';
import { commitTypeTokens } from '#source/checks/commit-type';

test('accepts every allowed type', () => {
  for (const token of commitTypeTokens()) {
    expect(commitMessageProblems(`${token}: add a change`)).toStrictEqual([]);
    expect(commitMessageProblems(`${token}(copy): add a change`)).toStrictEqual([]);
    expect(commitMessageProblems(`${token}!: add a change`)).toStrictEqual([]);
    expect(commitMessageProblems(`${token}(copy)!: add a change`)).toStrictEqual([]);
  }
});

test('reads the subject from the first line', () => {
  expect(commitMessageProblems('  feat: add a change\n\nMore text.')).toStrictEqual([]);
});

test('rejects an unknown type and a missing space', () => {
  const chore = commitMessageProblems('chore: tidy the files');
  expect(chore[0]).toBe('Commit subject must be a Conventional Commit.');
  expect(chore[1]?.includes('chore')).toBe(false);
  expect(chore[2]).toBe('Got: chore: tidy the files');
  const unknown = commitMessageProblems('wip: tidy the files');
  expect(unknown[0]).toBe('Commit subject must be a Conventional Commit.');
  expect(unknown[2]).toBe('Got: wip: tidy the files');
  expect(commitMessageProblems('feat:missing space')[2]).toBe('Got: feat:missing space');
  expect(commitMessageProblems('Feat: add a change')[2]).toBe('Got: Feat: add a change');
  expect(commitMessageProblems('')[2]).toBe('Got: ');
});
