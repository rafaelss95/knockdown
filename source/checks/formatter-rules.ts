import { isOxfmtConfigFile } from '#source/checks/file-kinds';

export function formatterCssProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!isOxfmtConfigFile(filePath)) {
    return [];
  }
  const patterns = ignorePatterns(text);
  if (patterns.includes('*.css')) {
    return [];
  }
  return [`${filePath} lets the formatter change CSS blank lines`];
}

function ignorePatterns(text: string): ReadonlyArray<string> {
  const [, body = ''] = /"ignorePatterns"\s*:\s*\[([\s\S]*?)\]/u.exec(text) ?? [];
  return [...body.matchAll(/"([^"]+)"/gu)].map(([, pattern = '']) => pattern);
}
