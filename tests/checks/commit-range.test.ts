import { describe, expect, test } from 'vitest';
import type { CommandOutput, CommandRunner } from '#source/checks/commit-range.ts';
import {
  commandOutputFromError,
  commitRangeProblems,
  gitCommandRunner,
} from '#source/checks/commit-range.ts';

const FAILED_PROCESS_STATUS = 2;
const IGNORED_STDOUT = 4;
const PARENT_PROCESS_STATUS = 3;
const REPOSITORY_GIT_CHECK_TIMEOUT_IN_MILLISECONDS = 30_000;

describe('commit range', () => {
  test('accepts an empty log and reports invalid subjects', () => {
    expect(commitRangeProblems(runner({ status: 0, stdout: '\n' }))).toEqual([]);
    expect(
      commitRangeProblems(runner({ status: 0, stdout: 'a1b2 feat: add a change\n\n' })),
    ).toEqual([]);
    expect(
      commitRangeProblems(
        runner({
          status: 0,
          stdout: 'a1b2 feat: add a change\nc3d4 chore: tidy\ne5f6 wip: tidy\n',
        }),
      ),
    ).toEqual(['Commits that are not Conventional Commits:', 'chore: tidy', 'wip: tidy']);
  });
  test('skips the one commit the owner exempted', () => {
    expect(
      commitRangeProblems(
        runner({
          status: 0,
          stdout:
            '44a0a33c91803157abb66381db48fe367f0741b3 chore(checks): let only primitives render\n',
        }),
      ),
    ).toEqual([]);
  });
  test('reports a failed git read', () => {
    expect(commitRangeProblems(runner({ status: 1, stdout: '' }))).toEqual([
      'Could not read the commits up to HEAD.',
    ]);
  });
  test('reads command failures without treating them as success', () => {
    expect(commandOutputFromError('missing')).toEqual({ status: 1, stdout: '' });
    expect(commandOutputFromError(null)).toEqual({ status: 1, stdout: '' });
    expect(commandOutputFromError({})).toEqual({ status: 1, stdout: '' });
    expect(commandOutputFromError({ status: FAILED_PROCESS_STATUS, stdout: 'partial' })).toEqual({
      status: FAILED_PROCESS_STATUS,
      stdout: 'partial',
    });
    expect(commandOutputFromError({ status: 'bad', stdout: IGNORED_STDOUT })).toEqual({
      status: 1,
      stdout: '',
    });
    const parent = { status: PARENT_PROCESS_STATUS, stdout: 'from-parent' };
    const child: object = Object.create(parent);
    expect(commandOutputFromError(child)).toEqual({ status: 1, stdout: '' });
  });
  test(
    'reads every commit up to HEAD',
    () => {
      const calls: (readonly string[])[] = [];
      const recording: CommandRunner = (command) => {
        calls.push(command);
        return { status: 0, stdout: '' };
      };
      expect(commitRangeProblems(recording)).toEqual([]);
      expect(calls).toEqual([['git', 'log', '--no-merges', '--format=%H %s', 'HEAD']]);
    },
    REPOSITORY_GIT_CHECK_TIMEOUT_IN_MILLISECONDS,
  );
  test('runs git', () => {
    expect(gitCommandRunner([]).status).toBe(1);
    expect(gitCommandRunner(['git', '--version']).status).toBe(0);
    expect(gitCommandRunner(['git', 'log', 'not-a-real-ref']).status).not.toBe(0);
    expect(commitRangeProblems(gitCommandRunner)).toEqual([]);
  });
});

function runner(output: CommandOutput): CommandRunner {
  return () => output;
}
