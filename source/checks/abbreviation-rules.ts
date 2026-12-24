import { isAbbreviationCheckedFile, isCopyFile } from '#source/checks/file-kinds';

const forbiddenWords = [
  'act',
  'bg',
  'btn',
  'cap',
  'cfg',
  'cta',
  'del',
  'desc',
  'el',
  'evt',
  'hl',
  'ig',
  'img',
  'info',
  'init',
  'js',
  'lg',
  'md',
  'msg',
  'nav',
  'num',
  'prev',
  'qty',
  'sm',
  'wa',
  'wpp',
];

const htmlTags = new Set(['img', 'nav']);
const packageNamePattern = /\bfaker-js\b/gu;
const sqlitePragmaPattern = /\bpragma_(?:index|table)_info\b/gu;

export function abbreviationProblems(filePath: string, text: string): readonly string[] {
  if (
    !isAbbreviationCheckedFile(filePath) ||
    filePath.endsWith('abbreviation-rules.ts') ||
    isCopyFile(filePath)
  ) {
    return [];
  }
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const word of forbiddenWordsIn(text)) {
    if (seen.has(word)) {
      continue;
    }
    seen.add(word);
    problems.push(`${filePath} uses the abbreviation ${word}`);
  }
  return problems;
}

function forbiddenWordsIn(text: string): readonly string[] {
  const withoutAddresses = text
    .replace(packageNamePattern, ' ')
    .replace(sqlitePragmaPattern, ' ')
    .replace(/https?:\/\/\S+/gu, ' ')
    .replace(/\.(?:cjs|css|html|js|json|jsx|md|mjs|svg|ts|tsx)\b/gu, ' ')
    .replace(/\bimg-src\b/gu, ' ');
  const words: string[] = [];
  for (const token of withoutAddresses.match(/[A-Za-z][A-Za-z0-9_-]*/gu) ?? []) {
    if (htmlTags.has(token)) {
      continue;
    }
    for (const word of tokenWords(token)) {
      if (!forbiddenWords.includes(word)) {
        continue;
      }
      if (word === 'init' && !isInitAbbreviation(token)) {
        continue;
      }
      words.push(word);
    }
  }
  return words;
}

function isInitAbbreviation(token: string): boolean {
  return /^init[A-Z]/u.test(token) || token === 'init';
}

function tokenWords(token: string): readonly string[] {
  const words: string[] = [];
  for (const piece of token.split(/[_-]/u)) {
    if (/^[0-9a-f]{3,8}$/iu.test(piece) && /\d/u.test(piece)) {
      continue;
    }
    const parts = piece.match(/[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+/gu) ?? [];
    for (const part of parts) {
      words.push(part.toLowerCase());
    }
  }
  return words;
}
