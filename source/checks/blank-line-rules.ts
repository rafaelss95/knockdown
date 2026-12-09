import ts from "typescript";
import { isAstroFile, isScriptFile, scriptKindForPath } from "#source/checks/file-kinds.ts";

const FRONTMATTER_FENCE_LENGTH = 3;

type LineSpan = {
  end: number;
  start: number;
};

export function blankLineAfterImportProblems(filePath: string, text: string): readonly string[] {
  if (isAstroFile(filePath)) {
    const problems: string[] = [];
    const frontmatter = frontmatterSlice(text);
    if (frontmatter != null) {
      problems.push(...importGapProblems(filePath, frontmatter.text, ts.ScriptKind.TS));
    }
    for (const script of scriptSlices(text)) {
      problems.push(...importGapProblems(filePath, script.text, script.kind));
    }
    return problems;
  }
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
  const lines = text.split("\n");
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
  if (isAstroFile(filePath)) {
    return astroProblems(filePath, text);
  }
  if (!isScriptFile(filePath)) {
    return [];
  }
  return problemsInSource(filePath, text, scriptKindForPath(filePath));
}

export function stripBlankLinesInsideFunctions(filePath: string, text: string): string {
  if (isAstroFile(filePath)) {
    return stripAstro(text);
  }
  if (!isScriptFile(filePath)) {
    return text;
  }
  return stripSource(text, scriptKindForPath(filePath));
}

export function blankLineBetweenMemberProblems(filePath: string, text: string): readonly string[] {
  if (isAstroFile(filePath)) {
    const problems: string[] = [];
    const frontmatter = frontmatterSlice(text);
    if (frontmatter != null) {
      problems.push(...betweenMemberProblems(filePath, frontmatter.text, ts.ScriptKind.TS));
    }
    for (const script of scriptSlices(text)) {
      problems.push(...betweenMemberProblems(filePath, script.text, script.kind));
    }
    return problems;
  }
  if (!isScriptFile(filePath)) {
    return [];
  }
  return betweenMemberProblems(filePath, text, scriptKindForPath(filePath));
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

function betweenMemberProblems(
  filePath: string,
  text: string,
  kind: ts.ScriptKind,
): readonly string[] {
  const source = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, true, kind);
  return blankLineBetweenMemberProblemsFromSource(filePath, source);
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
        `${filePath} must keep a blank line between ${previous.name?.text ?? "function"} and ${statement.name?.text ?? "function"}`,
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
  const lines = source.text.split("\n");
  for (let line = endLine + 1; line < startLine; line += 1) {
    const content = lines[line];
    if (content != null && content.trim().length === 0) {
      return true;
    }
  }
  return false;
}

export function formatterBlankLineProblems(filePath: string, text: string): readonly string[] {
  if (!filePath.endsWith("package.json")) {
    return [];
  }
  if (text.includes("strip-function-blank-lines.ts") && text.includes("--check")) {
    return [];
  }
  return [`${filePath} does not check blank lines inside functions`];
}

function astroProblems(filePath: string, text: string): readonly string[] {
  const problems: string[] = [];
  const frontmatter = frontmatterSlice(text);
  if (frontmatter != null) {
    problems.push(...problemsInSource(filePath, frontmatter.text, ts.ScriptKind.TS));
  }
  for (const script of scriptSlices(text)) {
    problems.push(...problemsInSource(filePath, script.text, script.kind));
  }
  return problems;
}

function stripAstro(text: string): string {
  let next = text;
  const scripts = scriptSlices(text);
  for (let index = scripts.length - 1; index >= 0; index -= 1) {
    const script = scripts[index];
    if (script == null) {
      continue;
    }
    const stripped = stripSource(script.text, script.kind);
    next = next.slice(0, script.start) + stripped + next.slice(script.end);
  }
  const frontmatter = frontmatterSlice(next);
  if (frontmatter == null) {
    return next;
  }
  const stripped = stripSource(frontmatter.text, ts.ScriptKind.TS);
  return next.slice(0, frontmatter.start) + stripped + next.slice(frontmatter.end);
}

function problemsInSource(filePath: string, text: string, kind: ts.ScriptKind): readonly string[] {
  const lines = text.split("\n");
  const problems: string[] = [];
  for (const line of interiorBlankLines(text, kind)) {
    const content = lines[line];
    if (content != null && content.trim().length === 0) {
      problems.push(`${filePath} has a blank line inside a function at line ${String(line + 1)}`);
    }
  }
  return problems;
}

function stripSource(text: string, kind: ts.ScriptKind): string {
  const lines = text.split("\n");
  const blank = new Set(interiorBlankLines(text, kind));
  const kept = lines.filter((line, index) => line.trim().length > 0 || !blank.has(index));
  return kept.join("\n");
}

function interiorBlankLines(text: string, kind: ts.ScriptKind): readonly number[] {
  const source = ts.createSourceFile("snippet.ts", text, ts.ScriptTarget.Latest, true, kind);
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
  const lines = text.split("\n");
  const content = lines[line];
  return content != null && content.trim().length === 0;
}

function lineStart(text: string, line: number): number {
  let offset = 0;
  let current = 0;
  while (current < line) {
    const next = text.indexOf("\n", offset);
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

type ScriptSlice = {
  end: number;
  kind: ts.ScriptKind;
  start: number;
  text: string;
};

function scriptSlices(text: string): readonly ScriptSlice[] {
  const slices: ScriptSlice[] = [];
  const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/giu;
  for (const match of text.matchAll(pattern)) {
    const body = match[2];
    const index = match.index;
    if (body == null || index == null) {
      continue;
    }
    const open = match[0].indexOf(">") + 1;
    const kind = (match[1] ?? "").includes("tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    slices.push({
      end: index + open + body.length,
      kind,
      start: index + open,
      text: body,
    });
  }
  return slices;
}

type FrontmatterSlice = {
  end: number;
  start: number;
  text: string;
};

function frontmatterSlice(text: string): FrontmatterSlice | null {
  if (!text.startsWith("---")) {
    return null;
  }
  const end = text.indexOf("\n---", FRONTMATTER_FENCE_LENGTH);
  if (end === -1) {
    return null;
  }
  return { end, start: FRONTMATTER_FENCE_LENGTH, text: text.slice(FRONTMATTER_FENCE_LENGTH, end) };
}
