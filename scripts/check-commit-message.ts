import { readFileSync } from 'node:fs';
import { commitMessageProblems } from '#source/checks/commit-message';
import { reportProblems } from '#source/checks/report';

const COMMAND_ARGUMENT_INDEX = 2;

function commitText(commandArguments: ReadonlyArray<string>): string {
  const [filePath] = commandArguments;
  if (filePath != null && !filePath.startsWith('--')) {
    return readFileSync(filePath, 'utf8');
  }
  return process.env.COMMIT_TITLE ?? '';
}

const commandArguments = process.argv.slice(COMMAND_ARGUMENT_INDEX);
process.exitCode = reportProblems(commitMessageProblems(commitText(commandArguments)));
