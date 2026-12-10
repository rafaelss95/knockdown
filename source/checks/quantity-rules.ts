import ts from 'typescript';
import { isScriptFile, scriptKindForPath } from '#source/checks/file-kinds.ts';

const numberWords = [
  'billion',
  'digit',
  'eight',
  'eighteen',
  'eighty',
  'eleven',
  'fifteen',
  'fifty',
  'five',
  'forty',
  'four',
  'fourteen',
  'hundred',
  'million',
  'minus',
  'nine',
  'nineteen',
  'ninety',
  'number',
  'one',
  'point',
  'seven',
  'seventeen',
  'seventy',
  'six',
  'sixteen',
  'sixty',
  'ten',
  'thirteen',
  'thirty',
  'thousand',
  'three',
  'twelve',
  'twenty',
  'two',
  'value',
  'zero',
];

const measureWords = [
  'breakpoint',
  'delay',
  'distance',
  'duration',
  'gap',
  'height',
  'interval',
  'margin',
  'offset',
  'padding',
  'radius',
  'size',
  'thickness',
  'timeout',
  'width',
];

const unitWords = [
  'degrees',
  'em',
  'hours',
  'milliseconds',
  'minutes',
  'percent',
  'pixels',
  'rem',
  'seconds',
];

export function quantityNameProblems(filePath: string, text: string): readonly string[] {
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
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      isConst(node) &&
      isNumericInitializer(node.initializer)
    ) {
      problems.push(...nameProblems(filePath, node.name.text));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return problems;
}

function nameProblems(filePath: string, name: string): readonly string[] {
  const words = nameWords(name);
  if (words.length === 0 || hasDigit(name) || derivedFromValue(name, words)) {
    return [`${filePath} names the quantity ${name} after its value`];
  }
  if (words.some((word) => measureWords.includes(word)) && !hasUnit(words)) {
    return [`${filePath} quantity ${name} does not name its unit`];
  }
  return [];
}

function nameWords(name: string): readonly string[] {
  const words: string[] = [];
  const pieces = name.split('_');
  for (const piece of pieces) {
    const parts = piece.match(/[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|\d+/gu) ?? [];
    for (const part of parts) {
      words.push(part.toLowerCase());
    }
  }
  return words;
}

function derivedFromValue(name: string, words: readonly string[]): boolean {
  if (/^(?:number|value)[A-Z0-9]/u.test(name)) {
    return true;
  }
  return words.every((word) => numberWords.includes(word));
}

function hasUnit(words: readonly string[]): boolean {
  for (let index = 0; index < words.length - 1; index += 1) {
    if (words[index] === 'in' && unitWords.includes(words[index + 1] ?? '')) {
      return true;
    }
  }
  return false;
}

function hasDigit(name: string): boolean {
  return /\d/u.test(name);
}

function isConst(node: ts.VariableDeclaration): boolean {
  const list = node.parent;
  return ts.isVariableDeclarationList(list) && (list.flags & ts.NodeFlags.Const) !== 0;
}

function isNumericInitializer(initializer: ts.Expression | undefined): boolean {
  if (initializer == null) {
    return false;
  }
  if (ts.isNumericLiteral(initializer)) {
    return true;
  }
  return (
    ts.isPrefixUnaryExpression(initializer) &&
    initializer.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(initializer.operand)
  );
}
