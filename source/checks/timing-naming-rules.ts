import ts from "typescript";
import { isScriptFile, scriptKindForPath } from "#source/checks/file-kinds.ts";

export const TIME_CONSTANT_MILLISECONDS_SUFFIX = "_IN_MILLISECONDS";
const timeMeasurePattern =
  /(?:Delay|Duration|Timeout|Interval|Hold|Stagger|Pause|Wait|Vibrate|SampleWindow)/u;

export function timingNamingProblems(filePath: string, text: string): readonly string[] {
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
  return timingNamingProblemsFromSource(source, filePath);
}

export function timingNamingProblemsFromSource(
  source: ts.SourceFile,
  filePath: string,
): readonly string[] {
  const problems: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      problems.push(...timeConstantProblems(filePath, node));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return [...new Set(problems)];
}

function timeConstantProblems(filePath: string, node: ts.VariableDeclaration): readonly string[] {
  if (!ts.isIdentifier(node.name) || node.initializer == null || !isNumeric(node.initializer)) {
    return [];
  }
  const name = node.name.text;
  if (name.endsWith(TIME_CONSTANT_MILLISECONDS_SUFFIX)) {
    return [];
  }
  if (!timeMeasurePattern.test(name)) {
    return [];
  }
  if (
    ts.isVariableStatement(node.parent) &&
    ts
      .getModifiers(node.parent as ts.VariableStatement)
      ?.some((modifier) => modifier.kind === ts.SyntaxKind.ConstKeyword)
  ) {
    return [
      `${filePath} must name the time constant ${name} with a ${TIME_CONSTANT_MILLISECONDS_SUFFIX} suffix`,
    ];
  }
  return [];
}

function isNumeric(initializer: ts.Expression): boolean {
  if (ts.isNumericLiteral(initializer)) {
    return true;
  }
  return (
    ts.isPrefixUnaryExpression(initializer) &&
    initializer.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(initializer.operand)
  );
}
