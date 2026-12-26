import ts from 'typescript';
import { everyNodeProblems } from '#source/checks/file-kinds';

const minimumChainLength = 2;
const builtinNamespaces = new Set(['Math', 'Node', 'Number', 'Symbol']);

export function controlFlowProblems(filePath: string, text: string): ReadonlyArray<string> {
  return everyNodeProblems(filePath, text, (node, source) => {
    if (ts.isIfStatement(node)) {
      return ifProblems(filePath, node, source);
    }
    if (ts.isConditionalExpression(node) && isEnumComparison(node.condition)) {
      return [
        `${filePath} chooses by ${node.condition.getText(source)} with a ternary instead of switch`,
      ];
    }
    return exclusiveIfProblems(filePath, statementsOf(node), source);
  });
}

function ifProblems(
  filePath: string,
  statement: ts.IfStatement,
  source: ts.SourceFile,
): ReadonlyArray<string> {
  const problems: string[] = [];
  if (isNegatedLogicalCondition(statement.expression)) {
    problems.push(`${filePath} negates a logical group instead of negating each condition`);
  }
  if (isEnumComparison(statement.expression)) {
    problems.push(
      `${filePath} branches on ${statement.expression.getText(source)} with if instead of switch`,
    );
  }
  const compared = statement.elseStatement == null ? null : equalityChain(statement, source);
  if (compared != null) {
    problems.push(`${filePath} compares ${compared} with if instead of switch`);
  }
  return problems;
}

function statementsOf(node: ts.Node): ReadonlyArray<ts.Statement> {
  const hasStatements =
    ts.isBlock(node) || ts.isSourceFile(node) || ts.isModuleBlock(node) || ts.isCaseClause(node);
  return hasStatements ? node.statements : [];
}

function isEnumComparison(expression: ts.Expression): boolean {
  let condition = expression;
  while (ts.isParenthesizedExpression(condition)) {
    condition = condition.expression;
  }
  return (
    ts.isBinaryExpression(condition) &&
    (condition.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken ||
      condition.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsEqualsToken) &&
    (isEnumMember(condition.left) || isEnumMember(condition.right))
  );
}

function isEnumMember(expression: ts.Expression): boolean {
  return (
    ts.isPropertyAccessExpression(expression) &&
    ts.isIdentifier(expression.expression) &&
    !builtinNamespaces.has(expression.expression.text) &&
    /^[A-Z][A-Za-z]*$/u.test(expression.expression.text) &&
    /^[A-Z][A-Z0-9_]*$/u.test(expression.name.text)
  );
}

function isNegatedLogicalCondition(expression: ts.Expression): boolean {
  let condition = expression;
  while (ts.isParenthesizedExpression(condition)) {
    condition = condition.expression;
  }
  if (
    !ts.isPrefixUnaryExpression(condition) ||
    condition.operator !== ts.SyntaxKind.ExclamationToken
  ) {
    return false;
  }
  let operand: ts.Expression = condition.operand;
  while (ts.isParenthesizedExpression(operand)) {
    operand = operand.expression;
  }
  return (
    ts.isBinaryExpression(operand) &&
    (operand.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ||
      operand.operatorToken.kind === ts.SyntaxKind.BarBarToken)
  );
}

function equalityChain(statement: ts.IfStatement, source: ts.SourceFile): string | null {
  let count = 0;
  let compared = '';
  let current: ts.Statement | undefined = statement;
  while (current != null && ts.isIfStatement(current)) {
    const name = comparedName(current.expression, source);
    if (name == null) {
      return null;
    }
    if (compared === '') {
      compared = name;
    }
    if (name !== compared) {
      return null;
    }
    count += 1;
    const following: ts.Statement | undefined = current.elseStatement;
    if (following != null && ts.isIfStatement(following)) {
      current = following;
      continue;
    }
    break;
  }
  if (count < minimumChainLength) {
    return null;
  }
  return compared;
}

function comparedName(expression: ts.Expression, source: ts.SourceFile): string | null {
  if (
    !ts.isBinaryExpression(expression) ||
    expression.operatorToken.kind !== ts.SyntaxKind.EqualsEqualsEqualsToken
  ) {
    return null;
  }
  if (ts.isStringLiteral(expression.right) || ts.isNumericLiteral(expression.right)) {
    return expression.left.getText(source);
  }
  if (ts.isStringLiteral(expression.left) || ts.isNumericLiteral(expression.left)) {
    return expression.right.getText(source);
  }
  return null;
}

function exclusiveIfProblems(
  filePath: string,
  statements: ReadonlyArray<ts.Statement>,
  source: ts.SourceFile,
): ReadonlyArray<string> {
  const problems: string[] = [];
  const firstIndex = statements.findIndex((statement) => !isGuard(statement));
  let run = 0;
  let compared = '';
  const flush = (): void => {
    if (run >= minimumChainLength) {
      problems.push(`${filePath} compares ${compared} with separate if statements`);
    }
    run = 0;
    compared = '';
  };
  for (const statement of firstIndex === -1 ? [] : statements.slice(firstIndex)) {
    const name = loneComparison(statement, source);
    if (name == null || (run > 0 && compared !== name)) {
      flush();
      continue;
    }
    compared = name;
    run += 1;
  }
  flush();
  return problems;
}

function loneComparison(statement: ts.Statement, source: ts.SourceFile): string | null {
  if (!ts.isIfStatement(statement) || statement.elseStatement != null || isGuard(statement)) {
    return null;
  }
  return comparedName(statement.expression, source);
}

function isGuard(statement: ts.Statement | undefined): boolean {
  if (statement == null || !ts.isIfStatement(statement) || statement.elseStatement != null) {
    return false;
  }
  return isExit(statement.thenStatement);
}

function isExit(statement: ts.Statement): boolean {
  if (ts.isBlock(statement)) {
    return statement.statements.every((entry) => isExit(entry));
  }
  return (
    ts.isReturnStatement(statement) ||
    ts.isThrowStatement(statement) ||
    ts.isBreakStatement(statement) ||
    ts.isContinueStatement(statement)
  );
}
