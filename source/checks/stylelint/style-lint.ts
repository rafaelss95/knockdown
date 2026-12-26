import { relative } from 'node:path';
import stylelint from 'stylelint';
import { isCssFile } from '#source/checks/file-kinds';
import { listFiles } from '#source/checks/files';
import { styleConfig } from '#source/checks/stylelint/style-config';

export async function styleProblems(
  root: string,
  shouldFix: boolean,
): Promise<ReadonlyArray<string>> {
  const files = listFiles(root).filter((filePath) => isCssFile(filePath));
  if (files.length === 0) {
    return [];
  }
  const { results } = await stylelint.lint({
    config: styleConfig(),
    configBasedir: root,
    cwd: root,
    files: [...files],
    fix: shouldFix,
  });
  const problems: string[] = [];
  for (const result of results) {
    const filePath = relative(root, result.source ?? '');
    for (const warning of result.warnings) {
      problems.push(
        `${filePath}:${String(warning.line)}:${String(warning.column)} ${warning.text}`,
      );
    }
    for (const warning of result.invalidOptionWarnings) {
      problems.push(`${filePath} ${warning.text}`);
    }
  }
  return problems;
}
