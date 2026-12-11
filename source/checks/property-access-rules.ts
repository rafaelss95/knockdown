import ts from 'typescript';
import { isScriptFile, scriptKindForPath } from '#source/checks/file-kinds';

export function bracketAccessProblems(filePath: string, text: string): readonly string[] {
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
    const name = dottedName(node);
    if (name != null) {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
      problems.push(
        `${filePath}:${String(line + 1)} reads ${name} with brackets, write .${name} instead`,
      );
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return problems;
}

function dottedName(node: ts.Node): string | null {
  if (!ts.isElementAccessExpression(node)) {
    return null;
  }
  const argument = node.argumentExpression;
  if (!ts.isStringLiteralLike(argument)) {
    return null;
  }
  return isIdentifierName(argument.text) ? argument.text : null;
}

function isIdentifierName(text: string): boolean {
  const [first, ...rest] = Array.from(text, (character) => character.codePointAt(0) ?? 0);
  if (first == null || !ts.isIdentifierStart(first, ts.ScriptTarget.Latest)) {
    return false;
  }
  return rest.every((codePoint) => ts.isIdentifierPart(codePoint, ts.ScriptTarget.Latest));
}
