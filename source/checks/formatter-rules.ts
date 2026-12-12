import { isOxfmtConfigFile } from '#source/checks/file-kinds';

export function formatterCssProblems(filePath: string, text: string): readonly string[] {
  if (!isOxfmtConfigFile(filePath)) {
    return [];
  }
  const patterns = ignorePatterns(text);
  if (patterns.includes('*.css')) {
    return [];
  }
  return [`${filePath} lets the formatter change CSS blank lines`];
}

function ignorePatterns(text: string): readonly string[] {
  const match = /"ignorePatterns"\s*:\s*\[([\s\S]*?)\]/u.exec(text);
  if (match == null) {
    return [];
  }
  const patterns: string[] = [];
  const body = match[1] ?? '';
  for (const item of body.matchAll(/"([^"]+)"/gu)) {
    const pattern = item[1];
    if (pattern != null) {
      patterns.push(pattern);
    }
  }
  return patterns;
}
