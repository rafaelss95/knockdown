import ts from 'typescript';
import { isScriptFile, scriptKindForPath } from '#source/checks/file-kinds';

type LineSpan = { end: number; start: number };

export function blankLineAfterImportProblems(filePath: string, text: string): readonly string[] {
  if (!isScriptFile(filePath)) {
    return [];
  }
  return importGapProblems(filePath, text, scriptKindForPath(filePath));
}

function importGapProblems(filePath: string, text: string, kind: ts.ScriptKind): readonly string[] {
  const source = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, true, kind);
  let lastImport: ts.Statement | null = null;
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) || ts.isImportEqualsDeclaration(statement)) {
      lastImport = statement;
      continue;
    }
    if (lastImport != null) {
      break;
    }
  }
  if (lastImport == null) {
    return [];
  }
  const endLine = source.getLineAndCharacterOfPosition(lastImport.end).line;
  const lines = text.split('\n');
  const nextLine = lines[endLine + 1];
  if (nextLine != null && nextLine.trim().length === 0) {
    return [];
  }
  if (endLine + 1 >= lines.length) {
    return [];
  }
  return [`${filePath} must keep a blank line after the import block`];
}

export function blankLineInsideFunctionProblems(filePath: string, text: string): readonly string[] {
  if (!isScriptFile(filePath)) {
    return [];
  }
  return problemsInSource(filePath, text, scriptKindForPath(filePath));
}

export function stripBlankLinesInsideFunctions(filePath: string, text: string): string {
  if (!isScriptFile(filePath)) {
    return text;
  }
  return stripSource(text, scriptKindForPath(filePath));
}

export function blankLineBetweenMemberProblemsFromSource(
  filePath: string,
  source: ts.SourceFile,
): readonly string[] {
  const problems: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isSourceFile(node) || ts.isModuleBlock(node)) {
      problems.push(...siblingMemberGapProblems(filePath, source, node.statements));
    }
    if (ts.isObjectLiteralExpression(node)) {
      problems.push(...objectMemberGapProblems(filePath, source, node));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return problems;
}

function siblingMemberGapProblems(
  filePath: string,
  source: ts.SourceFile,
  statements: ts.NodeArray<ts.Statement>,
): readonly string[] {
  const problems: string[] = [];
  let previous: ts.FunctionDeclaration | null = null;
  for (const statement of statements) {
    if (!ts.isFunctionDeclaration(statement)) {
      previous = null;
      continue;
    }
    if (previous != null && !hasBlankLineBetween(source, previous, statement)) {
      problems.push(
        `${filePath} must keep a blank line between ${previous.name?.text ?? 'function'} and ${statement.name?.text ?? 'function'}`,
      );
    }
    previous = statement;
  }
  return problems;
}

function objectMemberGapProblems(
  filePath: string,
  source: ts.SourceFile,
  object: ts.ObjectLiteralExpression,
): readonly string[] {
  const problems: string[] = [];
  let previous: ts.MethodDeclaration | null = null;
  for (const property of object.properties) {
    if (!ts.isMethodDeclaration(property)) {
      previous = null;
      continue;
    }
    if (previous != null && !hasBlankLineBetween(source, previous, property)) {
      problems.push(`${filePath} must keep a blank line between object methods`);
    }
    previous = property;
  }
  return problems;
}

function hasBlankLineBetween(source: ts.SourceFile, left: ts.Node, right: ts.Node): boolean {
  const endLine = source.getLineAndCharacterOfPosition(left.end).line;
  const startLine = source.getLineAndCharacterOfPosition(right.getStart(source)).line;
  const lines = source.text.split('\n');
  for (let line = endLine + 1; line < startLine; line += 1) {
    const content = lines[line];
    if (content != null && content.trim().length === 0) {
      return true;
    }
  }
  return false;
}

export function formatterBlankLineProblems(filePath: string, text: string): readonly string[] {
  if (!filePath.endsWith('package.json')) {
    return [];
  }
  if (text.includes('strip-function-blank-lines.ts') && text.includes('--check')) {
    return [];
  }
  return [`${filePath} does not check blank lines inside functions`];
}

function problemsInSource(filePath: string, text: string, kind: ts.ScriptKind): readonly string[] {
  return interiorBlankLines(text, kind).map(
    (line) => `${filePath} has a blank line inside a function at line ${String(line + 1)}`,
  );
}

function stripSource(text: string, kind: ts.ScriptKind): string {
  const blank = new Set(interiorBlankLines(text, kind));
  return text
    .split('\n')
    .filter((_, index) => !blank.has(index))
    .join('\n');
}

function interiorBlankLines(text: string, kind: ts.ScriptKind): readonly number[] {
  const source = ts.createSourceFile('snippet.ts', text, ts.ScriptTarget.Latest, true, kind);
  const strings = stringSpans(source);
  const lines: number[] = [];
  const visit = (node: ts.Node): void => {
    const body = blockBody(node);
    if (body != null) {
      const start = source.getLineAndCharacterOfPosition(body.getStart(source)).line;
      const end = source.getLineAndCharacterOfPosition(body.getEnd() - 1).line;
      for (let line = start + 1; line < end; line += 1) {
        if (isBlankLine(text, line) && !insideSpan(lineStart(text, line), strings)) {
          lines.push(line);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return lines;
}

function blockBody(node: ts.Node): ts.Block | null {
  const body = functionBody(node);
  if (body != null && ts.isBlock(body)) {
    return body;
  }
  return null;
}

function functionBody(node: ts.Node): ts.Node | null {
  if (
    ts.isArrowFunction(node) ||
    ts.isConstructorDeclaration(node) ||
    ts.isFunctionDeclaration(node) ||
    ts.isFunctionExpression(node) ||
    ts.isGetAccessorDeclaration(node) ||
    ts.isMethodDeclaration(node) ||
    ts.isSetAccessorDeclaration(node)
  ) {
    return node.body ?? null;
  }
  return null;
}

function stringSpans(source: ts.SourceFile): readonly LineSpan[] {
  const spans: LineSpan[] = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isStringLiteral(node) ||
      ts.isTemplateExpression(node) ||
      node.kind === ts.SyntaxKind.FirstTemplateToken
    ) {
      spans.push({ end: node.getEnd(), start: node.getStart(source) });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return spans;
}

function isBlankLine(text: string, line: number): boolean {
  const lines = text.split('\n');
  const content = lines[line];
  return content != null && content.trim().length === 0;
}

function lineStart(text: string, line: number): number {
  let offset = 0;
  let current = 0;
  while (current < line) {
    const next = text.indexOf('\n', offset);
    if (next === -1) {
      return text.length;
    }
    offset = next + 1;
    current += 1;
  }
  return offset;
}

function insideSpan(offset: number, spans: readonly LineSpan[]): boolean {
  for (const span of spans) {
    if (offset >= span.start && offset < span.end) {
      return true;
    }
  }
  return false;
}
