import { isOxfmtConfigFile } from '#source/checks/file-kinds';

const COMMENT_MARK_LENGTH = 2;
enum Kind {
  AT_RULE = 'at-rule',
  COMMENT = 'comment',
  DECLARATION = 'declaration',
  RULE = 'rule',
  STATEMENT = 'statement',
}

enum GapMode {
  KEEP = 'keep',
  NONE = 'none',
  ONE = 'one',
}

type CssSlice = {
  index: number;
  text: string;
};

type Parsed = {
  end: number;
  hasBlock: boolean;
  kind: Kind;
  start: number;
};

export function cssSpacingProblems(filePath: string, text: string): readonly string[] {
  const normalized = normalizeCssSpacing(text);
  if (normalized === text) {
    return [];
  }
  return [
    `${filePath} must keep one blank line between CSS rules at line ${String(firstDifferentLine(text, normalized))}`,
  ];
}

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

function normalizeCssSpacing(text: string): string {
  return normalizeList(text, 0, false).text;
}

function normalizeList(text: string, index: number, isNested: boolean): CssSlice {
  let output = '';
  let cursor = index;
  let previousKind: Kind | null = null;
  let hasSeenChild = false;
  while (cursor < text.length) {
    const gapStart = cursor;
    cursor = skipWhitespace(text, cursor);
    if (cursor >= text.length || (isNested && text.charAt(cursor) === '}')) {
      output += formatGap(text.slice(gapStart, cursor), GapMode.KEEP);
      break;
    }
    const node = readNode(text, cursor);
    output += formatGap(
      text.slice(gapStart, node.start),
      gapMode(isNested, hasSeenChild, previousKind, node.kind),
    );
    output += node.hasBlock ? normalizeBlock(text, node) : text.slice(node.start, node.end);
    hasSeenChild = true;
    previousKind = node.kind;
    cursor = node.end;
  }
  return { index: cursor, text: output };
}

function normalizeBlock(text: string, node: Parsed): string {
  const open = text.indexOf('{', node.start);
  const header = text.slice(node.start, open + 1);
  const inner = normalizeList(text, open + 1, true);
  return `${header}${inner.text}}`;
}

function gapMode(
  isNested: boolean,
  hasSeenChild: boolean,
  previousKind: Kind | null,
  kind: Kind,
): GapMode {
  switch (kind) {
    case Kind.AT_RULE:
    case Kind.RULE:
      return blockGapMode(isNested, hasSeenChild, previousKind);
    case Kind.COMMENT:
    case Kind.DECLARATION:
      return GapMode.KEEP;
    case Kind.STATEMENT:
      return statementGapMode(isNested, hasSeenChild, previousKind);
  }
}

function statementGapMode(
  isNested: boolean,
  hasSeenChild: boolean,
  previousKind: Kind | null,
): GapMode {
  switch (previousKind) {
    case Kind.STATEMENT:
      return GapMode.NONE;
    case Kind.AT_RULE:
    case Kind.COMMENT:
    case Kind.DECLARATION:
    case Kind.RULE:
    case null:
      return blockGapMode(isNested, hasSeenChild, previousKind);
  }
}

function blockGapMode(
  isNested: boolean,
  hasSeenChild: boolean,
  previousKind: Kind | null,
): GapMode {
  if (!isNested && !hasSeenChild) {
    return GapMode.KEEP;
  }
  switch (previousKind) {
    case Kind.AT_RULE:
    case Kind.DECLARATION:
    case Kind.RULE:
    case Kind.STATEMENT:
    case null:
      return isNested && !hasSeenChild ? GapMode.NONE : GapMode.ONE;
    case Kind.COMMENT:
      return GapMode.KEEP;
  }
}

function formatGap(gap: string, mode: GapMode): string {
  const indent = trailingIndent(gap);
  switch (mode) {
    case GapMode.KEEP:
      return keptGap(gap, indent);
    case GapMode.NONE:
      return `\n${indent}`;
    case GapMode.ONE:
      return `\n\n${indent}`;
  }
}

function keptGap(gap: string, indent: string): string {
  if (emptyLineCount(gap) > 0) {
    return `\n\n${indent}`;
  }
  if (gap.includes('\n')) {
    return `\n${indent}`;
  }
  return gap;
}

function emptyLineCount(gap: string): number {
  const matches = gap.match(/\n[ \t]*(?=\n)/gu);
  if (matches == null) {
    return 0;
  }
  return matches.length;
}

function trailingIndent(gap: string): string {
  const match = /\n([ \t]*)$/u.exec(gap);
  if (match == null) {
    return '';
  }
  return match[1] ?? '';
}

function readNode(text: string, index: number): Parsed {
  if (text.startsWith('/*', index)) {
    const end = text.indexOf('*/', index + COMMENT_MARK_LENGTH);
    return {
      end: end === -1 ? text.length : end + COMMENT_MARK_LENGTH,
      hasBlock: false,
      kind: Kind.COMMENT,
      start: index,
    };
  }
  const headerEnd = readUntilBraceOrSemicolon(text, index);
  if (text.charAt(headerEnd) === '{') {
    return {
      end: matchingBrace(text, headerEnd) + 1,
      hasBlock: true,
      kind: text.charAt(index) === '@' ? Kind.AT_RULE : Kind.RULE,
      start: index,
    };
  }
  const end = text.charAt(headerEnd) === ';' ? headerEnd + 1 : headerEnd;
  return {
    end,
    hasBlock: false,
    kind: text.charAt(index) === '@' ? Kind.STATEMENT : Kind.DECLARATION,
    start: index,
  };
}

function readUntilBraceOrSemicolon(text: string, index: number): number {
  let cursor = index;
  let quote = '';
  while (cursor < text.length) {
    const character = text.charAt(cursor);
    if (quote.length > 0) {
      if (character === '\\') {
        cursor += COMMENT_MARK_LENGTH;
        continue;
      } else if (character === quote) {
        quote = '';
      }
      cursor += 1;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      cursor += 1;
      continue;
    }
    if (character === '/' && text.charAt(cursor + 1) === '*') {
      const end = text.indexOf('*/', cursor + COMMENT_MARK_LENGTH);
      cursor = end === -1 ? text.length : end + COMMENT_MARK_LENGTH;
      continue;
    }
    if (character === '{' || character === ';') {
      return cursor;
    }
    cursor += 1;
  }
  return text.length;
}

function matchingBrace(text: string, open: number): number {
  let depth = 0;
  let cursor = open;
  let quote = '';
  while (cursor < text.length) {
    const character = text.charAt(cursor);
    if (quote.length > 0) {
      if (character === '\\') {
        cursor += COMMENT_MARK_LENGTH;
        continue;
      } else if (character === quote) {
        quote = '';
      }
      cursor += 1;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      cursor += 1;
      continue;
    }
    if (character === '/' && text.charAt(cursor + 1) === '*') {
      const end = text.indexOf('*/', cursor + COMMENT_MARK_LENGTH);
      cursor = end === -1 ? text.length : end + COMMENT_MARK_LENGTH;
      continue;
    }
    switch (character) {
      case '{':
        depth += 1;
        break;
      case '}':
        depth -= 1;
        if (depth === 0) {
          return cursor;
        }
        break;
    }
    cursor += 1;
  }
  return Math.max(text.length - 1, open);
}

function skipWhitespace(text: string, index: number): number {
  let cursor = index;
  while (cursor < text.length && /\s/u.test(text.charAt(cursor))) {
    cursor += 1;
  }
  return cursor;
}

function firstDifferentLine(left: string, right: string): number {
  const leftLines = left.split('\n');
  const rightLines = right.split('\n');
  const limit = Math.min(leftLines.length, rightLines.length);
  let line = 0;
  while (line < limit && leftLines[line] === rightLines[line]) {
    line += 1;
  }
  return line + 1;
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
