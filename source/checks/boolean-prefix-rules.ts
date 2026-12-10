import ts from 'typescript';
import { isScriptFile, scriptKindForPath } from '#source/checks/file-kinds.ts';
import { formatList } from '#source/checks/format-list.ts';

export const BOOLEAN_PREFIXES = ['can', 'has', 'is', 'should'] as const;

export function booleanPrefixViolationMessage(filePath: string, name: string): string {
  return `${filePath} names the boolean ${name} without one of the prefixes ${formatList(BOOLEAN_PREFIXES)}`;
}

export function booleanPrefixProblems(filePath: string, text: string): readonly string[] {
  if (!isScriptFile(filePath)) {
    return [];
  }
  const source = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindForPath(filePath),
  );
  return booleanPrefixProblemsFromSource(source, filePath);
}

export function booleanPrefixProblemsFromSource(
  source: ts.SourceFile,
  filePath: string,
): readonly string[] {
  const problems: string[] = [];
  const visit = (node: ts.Node): void => {
    for (const name of booleanNames(node)) {
      if (!hasAllowedPrefix(name)) {
        problems.push(booleanPrefixViolationMessage(filePath, name));
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return [...new Set(problems)];
}

function booleanNames(node: ts.Node): readonly string[] {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && isBoolean(node)) {
    return [node.name.text];
  }
  if (ts.isParameter(node) && ts.isIdentifier(node.name) && isBoolean(node)) {
    return [node.name.text];
  }
  return [];
}

function isBoolean(node: ts.VariableDeclaration | ts.ParameterDeclaration): boolean {
  if (node.type != null) {
    return node.type.kind === ts.SyntaxKind.BooleanKeyword;
  }
  const initializer = node.initializer;
  if (initializer == null) {
    return false;
  }
  if (
    initializer.kind === ts.SyntaxKind.TrueKeyword ||
    initializer.kind === ts.SyntaxKind.FalseKeyword
  ) {
    return true;
  }
  return false;
}

function hasAllowedPrefix(name: string): boolean {
  const lower = name.replace(/([A-Z])/gu, '_$1').toLowerCase();
  return BOOLEAN_PREFIXES.some((prefix) => lower.startsWith(`${prefix}_`) || lower === prefix);
}
