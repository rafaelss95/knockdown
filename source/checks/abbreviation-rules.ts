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

const allowedAbbreviations = new Set([
  'alt',
  'css',
  'faq',
  'href',
  'html',
  'id',
  'json',
  'og',
  'src',
  'url',
]);

const htmlTags = new Set(['img', 'nav']);
const packageNamePattern = /\b(?:faker-js|solid-js)\b/gu;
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
    .replace(/copy\.text\.[A-Za-z0-9]+/gu, ' ')
    .replace(/https?:\/\/\S+/gu, ' ')
    .replace(/\bwa\\?\.me\b/gu, ' ')
    .replace(/\.(?:cjs|css|html|js|json|jsx|md|mjs|svg|ts|tsx)\b/gu, ' ')
    .replace(/\bimg-src\b/gu, ' ')
    .replace(/<img\b/gu, '< ')
    .replace(/<\/img\b/gu, '< ')
    .replace(/<nav\b/gu, '< ')
    .replace(/<\/nav\b/gu, '< ')
    .replace(/(["'`])img\1/gu, ' ')
    .replace(/(["'`])nav\1/gu, ' ');
  const words: string[] = [];
  for (const token of withoutAddresses.match(/[A-Za-z][A-Za-z0-9_-]*/gu) ?? []) {
    if (htmlTags.has(token) && !token.includes('-') && !token.includes('_')) {
      continue;
    }
    for (const word of tokenWords(token)) {
      if (!forbiddenWords.includes(word) || allowedAbbreviations.has(word)) {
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
