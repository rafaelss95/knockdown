import { extname, sep } from 'node:path';

const checkedExtensions = ['.css', '.ts', '.tsx'] as const;
const checkedFolders = [`${sep}source${sep}`, `${sep}tests${sep}`] as const;
const curlyQuotePattern = /[\u2018\u2019\u201C\u201D]/u;

export function quoteProblems(filePath: string, text: string): readonly string[] {
  const isCheckedFile =
    checkedExtensions.some((extension) => extname(filePath) === extension) &&
    checkedFolders.some((folder) => filePath.includes(folder));
  if (!isCheckedFile || !curlyQuotePattern.test(text)) {
    return [];
  }
  return [`${filePath} uses a curly quote; write straight quotes " and '`];
}
