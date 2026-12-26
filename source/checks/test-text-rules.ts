import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { isTypeScriptSourceFile, parsedScript } from '#source/checks/file-kinds';
import { listFiles, relativePathOf } from '#source/checks/files';

const CLIENT_TESTS_FOLDER = 'tests/client/';
const COPY_FILE = 'source/client/copy.ts';
const TEXTS_FOLDER = 'source/client/texts/';
const ACCENT_PATTERN = /[áàâãéêíóôõúç]/iu;
const dataCallNames = ['type', 'typeInto'] as const;
const MINIMUM_WORD_LENGTH = 3;
const queryOptionNames = ['description', 'name'] as const;
const QUERY_PATTERN =
  /^(?:find|get|query)(?:All)?By(?:AltText|DisplayValue|LabelText|PlaceholderText|Role|Text|Title)$/u;
const sharedWords = [
  'access',
  'admin',
  'app',
  'base',
  'box',
  'caixa',
  'card',
  'cards',
  'checklist',
  'complete',
  'csv',
  'data',
  'download',
  'for',
  'https',
  'item',
  'knockdown',
  'link',
  'links',
  'mail',
  'move',
  'onboarding',
  'original',
  'pdf',
  'real',
  'remove',
  'site',
  'some',
  'status',
  'total',
  'upload',
  'use',
  'worker',
  'zero',
] as const;
const shortWords = ['ao', 'da', 'de', 'em', 'na', 'os', 'ou', 'um'] as const;
const WORD_PATTERN = /\p{L}+/gu;

export function testTextProblems(root: string): ReadonlyArray<string> {
  const copyTexts: string[] = [];
  const testFiles: string[] = [];
  for (const filePath of listFiles(root)) {
    const relativePath = relativePathOf(root, filePath);
    if (relativePath === COPY_FILE || relativePath.startsWith(TEXTS_FOLDER)) {
      copyTexts.push(readFileSync(filePath, 'utf8'));
    }
    if (relativePath.startsWith(CLIENT_TESTS_FOLDER) && isTypeScriptSourceFile(relativePath)) {
      testFiles.push(relativePath);
    }
  }
  const vocabulary = copyVocabulary(copyTexts);
  return testFiles.flatMap((relativePath) =>
    visibleTextProblems(relativePath, readFileSync(`${root}/${relativePath}`, 'utf8'), vocabulary),
  );
}

export function copyVocabulary(copyTexts: ReadonlyArray<string>): ReadonlySet<string> {
  const vocabulary = new Set<string>();
  for (const text of copyTexts) {
    const visit = (node: ts.Node): void => {
      if (isLiteral(node) && !isKeyOrModule(node)) {
        for (const word of wordsOf(literalText(node))) {
          vocabulary.add(word);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(parsedScript(COPY_FILE, text));
  }
  for (const word of sharedWords) {
    vocabulary.delete(word);
  }
  return vocabulary;
}

export function visibleTextProblems(
  filePath: string,
  text: string,
  vocabulary: ReadonlySet<string>,
): ReadonlyArray<string> {
  const source = parsedScript(filePath, text);
  const problems: string[] = [];
  const visit = (node: ts.Node): void => {
    if (
      isLiteral(node) &&
      !isKeyOrModule(node) &&
      isVisibleText(literalText(node), vocabulary) &&
      !isTestData(node)
    ) {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart());
      problems.push(
        `${filePath}:${String(line + 1)} names the visible text "${literalText(node).trim()}" in place of the copy; take it from the copy or name the test data in a constant`,
      );
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return problems;
}

function calleeName(call: ts.CallExpression): string {
  const callee = call.expression;
  if (ts.isPropertyAccessExpression(callee)) {
    return callee.name.text;
  }
  return ts.isIdentifier(callee) ? callee.text : '';
}

function isDataArgument(call: ts.CallExpression, index: number): boolean {
  const name = calleeName(call);
  const isEvent =
    ts.isPropertyAccessExpression(call.expression) &&
    call.expression.expression.getText() === 'fireEvent';
  return isEvent || (dataCallNames.some((data) => data === name) && index > 0);
}

function isKeyOrModule(literal: ts.Node): boolean {
  const { parent } = literal;
  return isModuleReference(parent) || (ts.isPropertyAssignment(parent) && parent.name === literal);
}

function isModuleReference(node: ts.Node): boolean {
  return (
    ts.isImportDeclaration(node) ||
    ts.isExportDeclaration(node) ||
    (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
  );
}

function isLiteral(node: ts.Node): node is ts.RegularExpressionLiteral | TextPart {
  return isTextPart(node) || ts.isRegularExpressionLiteral(node);
}

function isTextPart(node: ts.Node): node is TextPart {
  return (
    ts.isStringLiteralLike(node) ||
    ts.isTemplateHead(node) ||
    ts.isTemplateMiddle(node) ||
    ts.isTemplateTail(node)
  );
}

function isQueryOption(property: ts.PropertyAssignment): boolean {
  const object = property.parent;
  const call = object.parent;
  return (
    ts.isCallExpression(call) &&
    QUERY_PATTERN.test(calleeName(call)) &&
    queryOptionNames.some((name) => name === property.name.getText())
  );
}

function isTestData(literal: ts.Node): boolean {
  for (let node: ts.Node = literal; !ts.isSourceFile(node); node = node.parent) {
    const { parent } = node;
    if (ts.isVariableDeclaration(parent) && parent.initializer === node) {
      return true;
    }
    if (ts.isPropertyAssignment(parent) && parent.initializer === node) {
      return !isQueryOption(parent);
    }
    if (ts.isCallExpression(parent) && ts.isExpression(node) && parent.arguments.includes(node)) {
      return isDataArgument(parent, parent.arguments.indexOf(node));
    }
  }
  return false;
}

function isVisibleText(text: string, vocabulary: ReadonlySet<string>): boolean {
  if (text.includes('://')) {
    return false;
  }
  return ACCENT_PATTERN.test(text) || wordsOf(text).some((word) => vocabulary.has(word));
}

function literalText(node: ts.RegularExpressionLiteral | TextPart): string {
  if (ts.isRegularExpressionLiteral(node)) {
    return node.text.slice(1, node.text.lastIndexOf('/'));
  }
  return node.text;
}

function wordsOf(text: string): ReadonlyArray<string> {
  const words: string[] = [];
  for (const word of text.toLowerCase().match(WORD_PATTERN) ?? []) {
    if (word.length < MINIMUM_WORD_LENGTH && !shortWords.some((short) => short === word)) {
      continue;
    }
    words.push(word);
  }
  return words;
}

type TextPart = ts.StringLiteralLike | ts.TemplateHead | ts.TemplateMiddle | ts.TemplateTail;
