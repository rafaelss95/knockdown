import { isWorkflowFile } from '#source/checks/file-kinds';

const draftCondition = 'github.event.pull_request.draft == false';
const pullRequestTypes = ['opened', 'ready_for_review', 'reopened', 'synchronize'];

export function workflowProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!isWorkflowFile(filePath)) {
    return [];
  }
  if (!triggersPullRequest(text)) {
    return [];
  }
  const problems: string[] = [];
  for (const type of pullRequestTypes) {
    if (!hasPullRequestType(text, type)) {
      problems.push(`${filePath} pull_request trigger is missing ${type}`);
    }
  }
  if (!text.includes('cancel-in-progress: true')) {
    problems.push(`${filePath} does not cancel the older run`);
  }
  for (const name of jobNames(text)) {
    if (!jobBody(text, name).includes(draftCondition)) {
      problems.push(`${filePath} job ${name} runs on a draft pull request`);
    }
  }
  return problems;
}

function triggersPullRequest(text: string): boolean {
  return /^on:/mu.test(text) && /^[ \t]*pull_request:/mu.test(text);
}

function hasPullRequestType(text: string, type: string): boolean {
  return new RegExp(`^[ \\t]*-[ \\t]+${type}[ \\t]*$`, 'mu').test(text);
}

function jobNames(text: string): ReadonlyArray<string> {
  const jobs = text.split(/^jobs:\s*$/mu)[1] ?? '';
  const names: string[] = [];
  for (const line of jobs.split('\n')) {
    const match = /^ {2}([a-z0-9-]+):\s*$/u.exec(line);
    if (match?.[1] != null) {
      names.push(match[1]);
    }
  }
  return names;
}

function jobBody(text: string, name: string): string {
  const lines = text.split('\n');
  const start = lines.indexOf(`  ${name}:`);
  if (start === -1) {
    return '';
  }
  const body: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^ {2}[a-z0-9-]+:\s*$/u.test(line)) {
      break;
    }
    body.push(line);
  }
  return body.join('\n');
}
