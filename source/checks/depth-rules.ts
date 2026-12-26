import { listFiles, relativePathOf } from '#source/checks/files';

const FOLDER_DEPTH_ADJUSTMENT = 2;
const maximumDepth = 3;
const folderRoots = new Set([
  '.github',
  'docs',
  'migrations',
  'public',
  'scripts',
  'source',
  'tests',
]);

export function folderDepthProblems(root: string): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const filePath of listFiles(root)) {
    const relativePath = relativePathOf(root, filePath);
    const parts = relativePath.split('/');
    const rootName = parts[0] ?? '';
    if (!folderRoots.has(rootName)) {
      continue;
    }
    const folderDepth = parts.length - FOLDER_DEPTH_ADJUSTMENT;
    if (folderDepth > maximumDepth) {
      problems.push(`${relativePath} is nested more than ${String(maximumDepth)} folders deep`);
    }
  }
  return problems;
}
