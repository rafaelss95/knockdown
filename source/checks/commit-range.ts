import { execFileSync } from 'node:child_process';
import { isConventionalCommitSubject } from '#source/checks/commit-type.ts';

export type CommandOutput = {
  status: number;
  stdout: string;
};

export type CommandRunner = (command: readonly string[]) => CommandOutput;

const commitLogCommand = ['git', 'log', '--no-merges', '--format=%H %s', 'HEAD'] as const;
const exemptCommitHashes = ['44a0a33c91803157abb66381db48fe367f0741b3'] as const;

export function commandOutputFromError(error: unknown): CommandOutput {
  if (typeof error !== 'object' || error == null || !('status' in error)) {
    return { status: 1, stdout: '' };
  }
  const statusValue = ownField(error, 'status');
  const stdoutValue = ownField(error, 'stdout');
  return {
    status: typeof statusValue === 'number' ? statusValue : 1,
    stdout: typeof stdoutValue === 'string' ? stdoutValue : '',
  };
}

export function gitCommandRunner(command: readonly string[]): CommandOutput {
  const file = command[0];
  if (file == null) {
    return { status: 1, stdout: '' };
  }
  try {
    const stdout = execFileSync(file, command.slice(1), {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { status: 0, stdout };
  } catch (error: unknown) {
    return commandOutputFromError(error);
  }
}

export function commitRangeProblems(runner: CommandRunner): readonly string[] {
  const result = runner(commitLogCommand);
  if (result.status !== 0) {
    return ['Could not read the commits up to HEAD.'];
  }
  const invalid: string[] = [];
  for (const line of result.stdout.split('\n')) {
    const [hash = '', ...words] = line.trim().split(' ');
    const subject = words.join(' ');
    const isExempt = exemptCommitHashes.some((exempt) => exempt === hash);
    if (hash.length === 0 || isExempt || isConventionalCommitSubject(subject)) {
      continue;
    }
    invalid.push(subject);
  }
  if (invalid.length === 0) {
    return [];
  }
  return ['Commits that are not Conventional Commits:', ...invalid];
}

function ownField(value: object, key: string): unknown {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  if (descriptor == null) {
    return null;
  }
  const field: unknown = descriptor.value;
  return field;
}
