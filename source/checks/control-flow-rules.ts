import ts from 'typescript';
import { isScriptFile, scriptKindForPath } from '#source/checks/file-kinds';

const minimumChainLength = 2;
const builtinNamespaces = new Set(['Math', 'Node', 'Number', 'Symbol']);

export function controlFlowProblems(filePath: string, text: string): readonly string[] {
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
  const problems: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isIfStatement(node) && isNegatedLogicalCondition(node.expression)) {
      problems.push(`${filePath} negates a logical group instead of negating each condition`);
    }
    if (ts.isConditionalExpression(node) && isEnumComparison(node.condition)) {
      problems.push(
        `${filePath} chooses by ${node.condition.getText(source)} with a ternary instead of switch`,
      );
    }
    if (ts.isIfStatement(node) && isEnumComparison(node.expression)) {
      problems.push(
        `${filePath} branches on ${node.expression.getText(source)} with if instead of switch`,
      );
    }
    if (ts.isIfStatement(node) && node.elseStatement != null) {
      const compared = equalityChain(node, source);
      if (compared != null) {
        problems.push(`${filePath} compares ${compared} with if instead of switch`);
      }
    }
    if (
      ts.isBlock(node) ||
      ts.isSourceFile(node) ||
      ts.isModuleBlock(node) ||
      ts.isCaseClause(node)
    ) {
      problems.push(...exclusiveIfProblems(filePath, node.statements, source));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return problems;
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
  statements: readonly ts.Statement[],
  source: ts.SourceFile,
): readonly string[] {
  const problems: string[] = [];
  let index = 0;
  while (index < statements.length && isGuard(statements[index])) {
    index += 1;
  }
  let run = 0;
  let compared = '';
  for (let cursor = index; cursor < statements.length; cursor += 1) {
    const statement = statements[cursor];
    if (
      statement != null &&
      ts.isIfStatement(statement) &&
      statement.elseStatement == null &&
      !isGuard(statement)
    ) {
      const name = comparedName(statement.expression, source);
      if (name != null && (compared === '' || compared === name)) {
        compared = name;
        run += 1;
        continue;
      }
    }
    if (run >= minimumChainLength) {
      problems.push(`${filePath} compares ${compared} with separate if statements`);
    }
    run = 0;
    compared = '';
  }
  if (run >= minimumChainLength) {
    problems.push(`${filePath} compares ${compared} with separate if statements`);
  }
  return problems;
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
