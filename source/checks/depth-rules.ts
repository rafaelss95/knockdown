import { isAstroFile, isStyleSourceFile } from '#source/checks/file-kinds.ts';
import { listFiles } from '#source/checks/files.ts';

const COMMENT_MARK_LENGTH = 2;
const FOLDER_DEPTH_ADJUSTMENT = 2;
const maximumDepth = 3;
const folderRoots = ['.github', 'docs', 'migrations', 'public', 'scripts', 'source', 'tests'];

export function folderDepthProblems(root: string): readonly string[] {
  const problems: string[] = [];
  for (const filePath of listFiles(root)) {
    const relativePath = filePath.slice(root.length + 1).replaceAll('\\', '/');
    const parts = relativePath.split('/');
    const rootName = parts[0] ?? '';
    if (!folderRoots.includes(rootName)) {
      continue;
    }
    const folderDepth = parts.length - FOLDER_DEPTH_ADJUSTMENT;
    if (folderDepth > maximumDepth) {
      problems.push(`${relativePath} is nested more than ${String(maximumDepth)} folders deep`);
    }
  }
  return problems;
}

export function cssDepthProblems(filePath: string, text: string): readonly string[] {
  if (!isStyleSourceFile(filePath)) {
    return [];
  }
  const problems: string[] = [];
  const style = isAstroFile(filePath) ? styleText(text) : text;
  let index = 0;
  let buffer = '';
  const parents: number[] = [];
  while (index < style.length) {
    const character = style.charAt(index);
    if (character === '/' && style.charAt(index + 1) === '*') {
      const end = style.indexOf('*/', index + COMMENT_MARK_LENGTH);
      index = end === -1 ? style.length : end + COMMENT_MARK_LENGTH;
      continue;
    }
    if (character === '"' || character === "'") {
      index = skipString(style, index);
      buffer += ' ';
      continue;
    }
    switch (character) {
      case '{': {
        const selector = buffer.trim();
        buffer = '';
        const own = selector.startsWith('@') ? 0 : deepestSelector(selector);
        const depth = parentDepth(parents) + own;
        if (own > 0 && depth > maximumDepth) {
          problems.push(`${filePath} selector is nested ${String(depth)} levels deep`);
        }
        parents.push(own);
        index += 1;
        continue;
      }
      case '}': {
        parents.pop();
        buffer = '';
        index += 1;
        continue;
      }
    }
    buffer += character;
    index += 1;
  }
  return problems;
}

function styleText(text: string): string {
  const blocks: string[] = [];
  for (const match of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/giu)) {
    const body = match[1];
    if (body != null) {
      blocks.push(body);
    }
  }
  return blocks.join('\n');
}

function parentDepth(parents: readonly number[]): number {
  return parents.reduce((total, depth) => total + depth, 0);
}

function deepestSelector(selector: string): number {
  let deepest = 0;
  for (const part of splitSelectors(selector)) {
    deepest = Math.max(deepest, compoundCount(part));
  }
  return deepest;
}

function splitSelectors(selector: string): readonly string[] {
  const parts: string[] = [];
  let buffer = '';
  let depth = 0;
  for (const character of selector) {
    if (character === '(') {
      depth += 1;
    }
    if (character === ')' && depth > 0) {
      depth -= 1;
    }
    if (character === ',' && depth === 0) {
      parts.push(buffer);
      buffer = '';
      continue;
    }
    buffer += character;
  }
  if (buffer.trim().length > 0) {
    parts.push(buffer);
  }
  return parts;
}

function compoundCount(selector: string): number {
  let count = 0;
  let buffer = '';
  let depth = 0;
  const flush = (): void => {
    if (buffer.trim().length > 0) {
      count += 1;
    }
    buffer = '';
  };
  for (const character of selector) {
    if (character === '(') {
      depth += 1;
    }
    if (character === ')' && depth > 0) {
      depth -= 1;
    }
    if (
      depth === 0 &&
      (character === ' ' || character === '>' || character === '+' || character === '~')
    ) {
      flush();
      continue;
    }
    buffer += character;
  }
  flush();
  return count;
}

function skipString(text: string, start: number): number {
  const quote = text.charAt(start);
  let index = start + 1;
  while (index < text.length) {
    if (text.charAt(index) === '\\') {
      index += COMMENT_MARK_LENGTH;
      continue;
    }
    if (text.charAt(index) === quote) {
      return index;
    }
    index += 1;
  }
  return text.length - 1;
}
