import { readFileSync } from 'node:fs';
import { isCssFile, isMarkupFile, isScriptWithCjsFile } from '#source/checks/file-kinds';
import { listFiles } from '#source/checks/files';

const skipLinkTarget = 'content';
const referenceAttributes = [
  'aria-controls',
  'aria-describedby',
  'aria-errormessage',
  'aria-labelledby',
  'for',
  'htmlFor',
] as const;

export function identifierProblems(root: string): readonly string[] {
  const texts = listFiles(root)
    .filter((filePath) => isChecked(filePath))
    .map((filePath) => ({ filePath, text: readFileSync(filePath, 'utf8') }));
  const allowed = referencedIdentifiers(texts);
  allowed.add(skipLinkTarget);
  const problems: string[] = [];
  texts.forEach((file) => {
    problems.push(...fileIdentifierProblems(file, allowed));
  });
  return problems;
}

export function pageIdentifierProblems(filePath: string, text: string): readonly string[] {
  const page = { filePath, text };
  const allowed = referencedIdentifiers([page]);
  allowed.add(skipLinkTarget);
  return [fileIdentifierProblems(page, allowed), repeatedIdentifierProblems(page)].flat();
}

function repeatedIdentifierProblems(page: SourceText): readonly string[] {
  const seen = new Set<string>();
  const problems: string[] = [];
  for (const [, name = ''] of page.text.matchAll(/(?<![\w-])id="([^"]+)"/gu)) {
    if (seen.has(name)) {
      problems.push(`${page.filePath} gives ${name} an id more than once`);
      continue;
    }
    seen.add(name);
  }
  return problems;
}

function referencedIdentifiers(texts: readonly SourceText[]): Set<string> {
  const allowed = new Set<string>();
  const pattern = new RegExp(String.raw`\b(?:${referenceAttributes.join('|')})="([^"]*)"`, 'gu');
  texts.forEach((file) => {
    addReferences(file.text, pattern, allowed);
    addSvgReferences(file.text, allowed);
  });
  return allowed;
}

function addSvgReferences(text: string, allowed: Set<string>): void {
  for (const match of text.matchAll(/(?:url\(#|href="#)([A-Za-z_][\w-]*)/gu)) {
    const name = match[1];
    if (name != null) {
      allowed.add(name);
    }
  }
}

function addReferences(text: string, pattern: RegExp, allowed: Set<string>): void {
  for (const match of text.matchAll(pattern)) {
    addNames(match[1] ?? '', allowed);
  }
}

function addNames(value: string, allowed: Set<string>): void {
  value.split(/\s+/u).forEach((name) => {
    if (name.length > 0) {
      allowed.add(name);
    }
  });
}

function fileIdentifierProblems(file: SourceText, allowed: ReadonlySet<string>): readonly string[] {
  const problems: string[] = [];
  if (isMarkupFile(file.filePath)) {
    for (const match of file.text.matchAll(/(?<![\w-])id="([^"]+)"/gu)) {
      const name = match[1] ?? '';
      if (!allowed.has(name)) {
        problems.push(`${file.filePath} gives ${name} an id`);
      }
    }
  }
  const lookup = ['getElementBy', 'Id('].join('');
  if (file.text.includes(lookup)) {
    problems.push(`${file.filePath} uses getElementById`);
  }
  for (const match of file.text.matchAll(/querySelector(?:All)?\(\s*[`'"]#([A-Za-z_][\w-]*)/gu)) {
    const name = match[1] ?? '';
    if (!allowed.has(name)) {
      problems.push(`${file.filePath} selects #${name}`);
    }
  }
  if (isCssFile(file.filePath)) {
    problems.push(...styleIdentifierProblems(file, allowed));
  }
  return problems;
}

function styleIdentifierProblems(
  file: SourceText,
  allowed: ReadonlySet<string>,
): readonly string[] {
  const problems: string[] = [];
  const rules = file.text.replaceAll(/^@import [^;]+;$/gmu, '');
  for (const match of rules.matchAll(/(^|[^-\w#])#([A-Za-z_][\w-]*)/gu)) {
    const name = match[2] ?? '';
    if (allowed.has(name) || isHexColor(name)) {
      continue;
    }
    problems.push(`${file.filePath} selects #${name}`);
  }
  return problems;
}

function isHexColor(name: string): boolean {
  return /^[\da-f]{3}$/iu.test(name) || /^[\da-f]{6}$/iu.test(name) || /^[\da-f]{8}$/iu.test(name);
}

function isChecked(filePath: string): boolean {
  return isMarkupFile(filePath) || isScriptWithCjsFile(filePath) || isCssFile(filePath);
}

type SourceText = { readonly filePath: string; readonly text: string };
