import ts from 'typescript';
import { everyNodeProblems, isScriptFile } from '#source/checks/file-kinds';

export function valueProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!isScriptFile(filePath)) {
    return [];
  }
  return [
    ...everyNodeProblems(filePath, text, (node) => nodeProblems(filePath, node)),
    ...constGapProblems(filePath, text),
  ];
}

function nodeProblems(filePath: string, node: ts.Node): ReadonlyArray<string> {
  if (ts.isReturnStatement(node) && isUndefined(node.expression)) {
    return [`${filePath} returns undefined where null is required`];
  }
  if (assignsUndefined(node)) {
    return [`${filePath} assigns undefined where null is required`];
  }
  if (isStrictUndefinedComparison(node)) {
    return [
      `${filePath} compares to undefined with a strict equality operator, use == null or != null instead`,
    ];
  }
  if (ts.isTypeLiteralNode(node) && !ts.isTypeAliasDeclaration(node.parent)) {
    return [`${filePath} uses an inline object type where a named type is required`];
  }
  return [];
}

function assignsUndefined(node: ts.Node): boolean {
  if (ts.isVariableDeclaration(node) || ts.isPropertyAssignment(node)) {
    return isUndefined(node.initializer);
  }
  return (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
    isUndefined(node.right)
  );
}

function isStrictUndefinedComparison(node: ts.Node): boolean {
  return (
    ts.isBinaryExpression(node) &&
    (node.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken ||
      node.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsEqualsToken) &&
    (isUndefined(node.left) || isUndefined(node.right))
  );
}

function constGapProblems(filePath: string, text: string): ReadonlyArray<string> {
  const lines = text.split('\n');
  let isPreviousConst = false;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (line.trim().length === 0) {
      const next = lines[index + 1] ?? '';
      if (isPreviousConst && /^\s*(?:export\s+)?const\s/u.test(next)) {
        return [`${filePath} has a blank line between const declarations`];
      }
      continue;
    }
    isPreviousConst = /^\s*(?:export\s+)?const\s/u.test(line);
  }
  return [];
}

function isUndefined(node: ts.Expression | undefined): boolean {
  return node != null && ts.isIdentifier(node) && node.text === 'undefined';
}
