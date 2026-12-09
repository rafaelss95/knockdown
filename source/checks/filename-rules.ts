import { relative } from "node:path";
import { listFiles } from "#source/checks/files.ts";

const portuguesePrepositionPattern = /-(de|para|da|do)-/iu;

export function filenameProblems(root: string): readonly string[] {
  const problems: string[] = [];
  for (const filePath of listFiles(root)) {
    const relativePath = relative(root, filePath).replaceAll("\\", "/");
    const baseName = relativePath.split("/").at(-1) ?? relativePath;
    if (portuguesePrepositionPattern.test(baseName)) {
      problems.push(
        `${relativePath} must not include Portuguese prepositions in the file name`,
      );
    }
  }
  return problems;
}
