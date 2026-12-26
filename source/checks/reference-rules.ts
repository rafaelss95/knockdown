import { isMarkdownFile } from '#source/checks/file-kinds';

const referencePattern = /\b(?:FR|NFR|D)-\d+\b|§\d/u;

export function referenceProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (isMarkdownFile(filePath)) {
    return [];
  }
  const line = text.split('\n').findIndex((each) => referencePattern.test(each));
  if (line === -1) {
    return [];
  }
  return [
    `${filePath}:${String(line + 1)} names a decision or requirement; keep those references in the docs`,
  ];
}
