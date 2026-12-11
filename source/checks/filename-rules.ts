import { relative } from 'node:path';
import { listFiles } from '#source/checks/files';

const DESIGN_SYSTEM_SOURCE_FOLDER = 'source/client/design-system/';
const DESIGN_SYSTEM_TEST_FOLDER = 'tests/client/design-system/';
const portuguesePrepositionPattern = /-(de|para|da|do)-/iu;
const sourceNamePattern = /^(?<stem>[\w-]+)\.tsx?$/u;
const testNamePattern = /^(?<stem>[\w-]+)\.test\.tsx?$/u;

export function filenameProblems(root: string): readonly string[] {
  const relativePaths = listFiles(root).map((filePath) =>
    relative(root, filePath).replaceAll('\\', '/'),
  );
  const problems: string[] = [];
  for (const relativePath of relativePaths) {
    if (portuguesePrepositionPattern.test(baseNameOf(relativePath))) {
      problems.push(`${relativePath} must not include Portuguese prepositions in the file name`);
    }
  }
  problems.push(...designSystemTestProblems(relativePaths));
  return problems;
}

function baseNameOf(relativePath: string): string {
  return relativePath.split('/').at(-1) ?? relativePath;
}

function designSystemTestProblems(relativePaths: readonly string[]): readonly string[] {
  const sourceStems = new Set(
    stemsIn(relativePaths, DESIGN_SYSTEM_SOURCE_FOLDER, sourceNamePattern),
  );
  const problems: string[] = [];
  for (const relativePath of relativePaths) {
    if (!relativePath.startsWith(DESIGN_SYSTEM_TEST_FOLDER)) {
      continue;
    }
    const stem = testNamePattern.exec(baseNameOf(relativePath))?.groups?.['stem'];
    if (stem != null && sourceStems.has(stem)) {
      continue;
    }
    problems.push(
      `${relativePath} must be named after the ${DESIGN_SYSTEM_SOURCE_FOLDER} file it tests, as in button.test.tsx for button.tsx`,
    );
  }
  return problems;
}

function stemsIn(
  relativePaths: readonly string[],
  folder: string,
  namePattern: RegExp,
): readonly string[] {
  const stems: string[] = [];
  for (const relativePath of relativePaths) {
    if (!relativePath.startsWith(folder)) {
      continue;
    }
    const stem = namePattern.exec(relativePath.slice(folder.length))?.groups?.['stem'];
    if (stem != null) {
      stems.push(stem);
    }
  }
  return stems;
}
