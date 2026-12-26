import ts from 'typescript';
import { isCopyFile, parsedScript } from '#source/checks/file-kinds';

const numberPattern = /\d+(?:[.,:/]\d+)*/gu;
const allowedBeforePattern = /(?:(?:\barts?\.|\bCPC|\bCTN|\bEx\.:|\bLei|§)\s|\p{L})$/u;
const ordinalPattern = /^[ºª]/u;

export function copyNumberProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!isCopyFile(filePath)) {
    return [];
  }
  const source = parsedScript(filePath, text);
  const problems: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      return;
    }
    for (const part of literalParts(node)) {
      const number = writtenNumber(part);
      if (number.length > 0) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
        problems.push(
          `${filePath}:${String(line + 1)} writes the number ${number} in the copy; interpolate the constant or limit it comes from`,
        );
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return problems;
}

function literalParts(node: ts.Node): ReadonlyArray<string> {
  if (ts.isStringLiteralLike(node)) {
    return [node.text];
  }
  if (ts.isTemplateExpression(node)) {
    return [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
  }
  return [];
}

function writtenNumber(text: string): string {
  for (const match of text.matchAll(numberPattern)) {
    const before = text.slice(0, match.index);
    const after = text.slice(match.index + match[0].length);
    if (!allowedBeforePattern.test(before) && !ordinalPattern.test(after)) {
      return match[0];
    }
  }
  return '';
}
