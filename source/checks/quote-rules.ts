import { extname, sep } from 'node:path';

const checkedExtensions = ['.css', '.ts', '.tsx'] as const;
const checkedFolders = [`${sep}source${sep}`, `${sep}tests${sep}`] as const;
const curlyQuotePattern = /[\u2018\u2019\u201C\u201D]/u;
const commentPattern = /\/\*[\s\S]*?\*\//gu;
const CSS_EXTENSION = '.css';

export function quoteProblems(filePath: string, text: string): ReadonlyArray<string> {
  const isCheckedFile =
    checkedExtensions.some((extension) => extname(filePath) === extension) &&
    checkedFolders.some((folder) => filePath.includes(folder));
  if (!isCheckedFile) {
    return [];
  }
  const problems: string[] = [];
  if (curlyQuotePattern.test(text)) {
    problems.push(`${filePath} uses a curly quote; write straight quotes " and '`);
  }
  if (extname(filePath) === CSS_EXTENSION && text.replaceAll(commentPattern, '').includes("'")) {
    problems.push(`${filePath} uses single quotes; CSS strings take double quotes`);
  }
  return problems;
}
