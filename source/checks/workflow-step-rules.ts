import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SETUP_STEP_PATTERN =
  /^ {6}- (?:run: pnpm install --frozen-lockfile|uses: \.\/\.github\/actions\/setup)$/mu;
const RUN_STEP_PATTERN = /^ {6}- run: (?<step>pnpm .+)$/u;

export function workflowStepProblems(root: string): ReadonlyArray<string> {
  const folder = join(root, '.github', 'workflows');
  if (!existsSync(folder)) {
    return [];
  }
  return readdirSync(folder).flatMap((name) =>
    stepOrderProblems(join(folder, name), readFileSync(join(folder, name), 'utf8')),
  );
}

export function stepOrderProblems(filePath: string, text: string): ReadonlyArray<string> {
  const [, ...blocks] = text.split(SETUP_STEP_PATTERN);
  const problems: string[] = [];
  for (const block of blocks) {
    const steps = leadingSteps(block);
    if (isInOrder(steps)) {
      continue;
    }
    problems.push(`${filePath} runs ${steps.join(', ')} out of order`);
  }
  return problems;
}

function leadingSteps(block: string): ReadonlyArray<string> {
  const [, ...lines] = block.split('\n');
  const steps: string[] = [];
  for (const line of lines) {
    const step = RUN_STEP_PATTERN.exec(line)?.groups?.step;
    if (step == null) {
      break;
    }
    steps.push(step);
  }
  return steps;
}

function isInOrder(steps: ReadonlyArray<string>): boolean {
  const sortedSteps = steps.toSorted();
  return steps.every((step, index) => step === sortedSteps[index]);
}
