import ts from 'typescript';
import { everyNodeProblems } from '#source/checks/file-kinds';
import { formatList } from '#source/checks/format-list';

const BOOLEAN_PREFIXES = ['can', 'has', 'is', 'should'] as const;

export function booleanPrefixProblems(filePath: string, text: string): ReadonlyArray<string> {
  const names = everyNodeProblems(filePath, text, (node) =>
    booleanNames(node).filter((name) => !hasAllowedPrefix(name)),
  );
  return [...new Set(names)].map(
    (name) =>
      `${filePath} names the boolean ${name} without one of the prefixes ${formatList(BOOLEAN_PREFIXES)}`,
  );
}

function booleanNames(node: ts.Node): ReadonlyArray<string> {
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
  const { initializer } = node;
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
  const lower = name.replaceAll(/([A-Z])/gu, '_$1').toLowerCase();
  return BOOLEAN_PREFIXES.some((prefix) => lower.startsWith(`${prefix}_`) || lower === prefix);
}
