import { describe, expect, test } from 'vitest';
import { commitMessageProblems } from '#source/checks/commit-message.ts';
import { commitTypeTokens } from '#source/checks/commit-type.ts';

describe('commit subjects', () => {
  test('accepts every allowed type', () => {
    for (const token of commitTypeTokens()) {
      expect(commitMessageProblems(`${token}: add a change`)).toEqual([]);
      expect(commitMessageProblems(`${token}(copy): add a change`)).toEqual([]);
      expect(commitMessageProblems(`${token}!: add a change`)).toEqual([]);
      expect(commitMessageProblems(`${token}(copy)!: add a change`)).toEqual([]);
    }
  });
  test('reads the subject from the first line', () => {
    expect(commitMessageProblems('  feat: add a change\n\nMore text.')).toEqual([]);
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
});
