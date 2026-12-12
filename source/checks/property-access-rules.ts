import ts from 'typescript';
import { everyNodeProblems } from '#source/checks/file-kinds';

export function bracketAccessProblems(filePath: string, text: string): readonly string[] {
  return everyNodeProblems(filePath, text, (node, source) => {
    const problems: string[] = [];
    const name = dottedName(node);
    if (name != null) {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
      problems.push(
        `${filePath}:${String(line + 1)} reads ${name} with brackets, write .${name} instead`,
      );
    }
    return problems;
  });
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
