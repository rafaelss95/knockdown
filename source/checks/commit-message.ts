import { commitTypeTokens, isConventionalCommitSubject } from '#source/checks/commit-type';

export function commitMessageProblems(text: string): ReadonlyArray<string> {
  let firstLine = '';
  for (const line of text.split('\n')) {
    firstLine = line;
    break;
  }
  const subject = firstLine.trim();
  if (isConventionalCommitSubject(subject)) {
    return [];
  }
  return [
    'Commit subject must be a Conventional Commit.',
    `Allowed types: ${commitTypeTokens().join(', ')}`,
    `Got: ${subject}`,
  ];
}
