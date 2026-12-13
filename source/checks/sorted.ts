import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import {
  isJavaScriptFile,
  isJsonFile,
  isOxlintConfigFile,
  isPackageLockJsonFile,
  isTypeScriptSourceFile,
  parsedScript,
} from '#source/checks/file-kinds';
import { listFiles } from '#source/checks/files';
import { stripJsonComments } from '#source/checks/oxlint-rules';

const LIST_MARKER_LENGTH = 2;
const MIN_SORTABLE_LITERAL_COUNT = 2;
const sortedLiteralRoots = new Set(['scripts', 'source']);

export function checkSorted(root: string): readonly string[] {
  const problems: string[] = [];
  for (const filePath of listFiles(root)) {
    if (isJsonFile(filePath) && !isPackageLockJsonFile(filePath)) {
      problems.push(...jsonFileProblems(filePath));
    }
    if (isTypeScriptSourceFile(filePath)) {
      problems.push(...structureProblems(filePath, readFileSync(filePath, 'utf8')));
    }
    if (isSortedLiteralScope(filePath, root) && isLiteralCollectionFile(filePath)) {
      problems.push(...literalCollectionProblems(filePath, readFileSync(filePath, 'utf8')));
    }
  }
  const packagePath = join(root, 'package.json');
  if (existsSync(packagePath)) {
    problems.push(...checkScriptProblems(readFileSync(packagePath, 'utf8')));
  }
  problems.push(...stepProblems(join(root, '.github', 'workflows')));
  problems.push(...pathTextProblems(join(root, '.gitignore'), gitignoreProblems));
  problems.push(...pathTextProblems(join(root, 'README.md'), readmeListProblems));
  return problems;
}

export function checkScriptProblems(text: string): readonly string[] {
  const check = /"check": "(?<steps>[^"]+)"/u.exec(text)?.groups?.steps ?? '';
  const steps = check.split(' && ');
  return isInOrder(steps) ? [] : [`package.json check runs ${steps.join(', ')} out of order`];
}

export function workflowStepProblems(filePath: string, text: string): readonly string[] {
  const problems: string[] = [];
  for (const block of text
    .split(/^ {6}- (?:run: npm ci|uses: \.\/\.github\/actions\/setup)$/mu)
    .slice(1)) {
    const steps: string[] = [];
    for (const line of block.split('\n').slice(1)) {
      const step = /^ {6}- run: (?<step>npm .+)$/u.exec(line)?.groups?.step;
      if (step == null) {
        break;
      }
      steps.push(step);
    }
    if (!isInOrder(steps)) {
      problems.push(`${filePath} runs ${steps.join(', ')} out of order`);
    }
  }
  return problems;
}

function stepProblems(folder: string): readonly string[] {
  if (!existsSync(folder)) {
    return [];
  }
  return readdirSync(folder).flatMap((name) =>
    workflowStepProblems(join(folder, name), readFileSync(join(folder, name), 'utf8')),
  );
}

function isInOrder(steps: readonly string[]): boolean {
  return steps.every((step, index) => index === 0 || (steps[index - 1] ?? '') <= step);
}

function pathTextProblems(
  filePath: string,
  inspect: (text: string) => readonly string[],
): readonly string[] {
  if (!existsSync(filePath)) {
    return [`${filePath} is missing`];
  }
  return inspect(readFileSync(filePath, 'utf8'));
}

function jsonFileProblems(filePath: string): readonly string[] {
  const text = readFileSync(filePath, 'utf8');
  const source = isOxlintConfigFile(filePath) ? stripJsonComments(text) : text;
  try {
    const value: unknown = JSON.parse(source);
    return jsonKeyProblems(filePath, value, '$');
  } catch {
    return [`${filePath} is not valid JSON`];
  }
}

function jsonKeyProblems(filePath: string, value: unknown, pointer: string): string[] {
  if (Array.isArray(value)) {
    const problems: string[] = [];
    for (let index = 0; index < value.length; index += 1) {
      problems.push(...jsonKeyProblems(filePath, value[index], `${pointer}[${String(index)}]`));
    }
    return problems;
  }
  if (typeof value !== 'object' || value == null) {
    return [];
  }
  const entries = Object.entries(value);
  const keys = entries.map(([key]) => key);
  if (!isSorted(keys)) {
    return [`${filePath} ${pointer} keys are not sorted`];
  }
  const problems: string[] = [];
  for (const [key, child] of entries) {
    problems.push(...jsonKeyProblems(filePath, child, `${pointer}.${key}`));
  }
  return problems;
}

function structureProblems(filePath: string, text: string): string[] {
  const sourceFile = parsedScript(filePath, text);
  const problems: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isEnumDeclaration(node) && ts.isIdentifier(node.name)) {
      problems.push(...enumMemberProblems(filePath, node.name.text, node.members));
    }
    if (ts.isTypeAliasDeclaration(node) && ts.isTypeLiteralNode(node.type)) {
      problems.push(...typeFieldProblems(filePath, node.name.text, node.type));
    }
    if (ts.isJsxAttributes(node)) {
      problems.push(...jsxAttributeProblems(filePath, node, sourceFile));
    }
    const classes = classListOf(node);
    if (classes != null && !isSorted(classes)) {
      const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
      problems.push(
        `${filePath}:${String(line + 1)} class names are not sorted: ${classes.join(' ')}`,
      );
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return problems;
}

function classListOf(node: ts.Node): readonly string[] | null {
  const isClassAttribute = ts.isJsxAttribute(node) && node.name.getText() === 'className';
  const isClassProperty =
    ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && node.name.text === 'className';
  if (!isClassAttribute && !isClassProperty) {
    return null;
  }
  const text = classText(node.initializer);
  return text == null ? null : text.split(/\s+/u).filter((name) => name.length > 0);
}

function classText(initializer: ts.Node | undefined): string | null {
  if (initializer == null) {
    return null;
  }
  if (ts.isStringLiteral(initializer)) {
    return initializer.text;
  }
  if (ts.isJsxExpression(initializer)) {
    return classText(initializer.expression);
  }
  return null;
}

function jsxAttributeProblems(
  filePath: string,
  node: ts.JsxAttributes,
  sourceFile: ts.SourceFile,
): string[] {
  const groups: string[][] = [[]];
  for (const property of node.properties) {
    if (ts.isJsxSpreadAttribute(property)) {
      groups.push([]);
      continue;
    }
    groups.at(-1)?.push(property.name.getText(sourceFile));
  }
  const tag = node.parent.tagName.getText(sourceFile);
  const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
  return groups
    .filter((names) => !isSorted(names))
    .map(
      (names) =>
        `${filePath}:${String(line + 1)} <${tag}> attributes are not sorted: ${names.join(', ')}`,
    );
}

function isSortedLiteralScope(filePath: string, root: string): boolean {
  const relativePath = filePath.slice(root.length + 1).replaceAll('\\', '/');
  const top = relativePath.split('/')[0] ?? '';
  return sortedLiteralRoots.has(top);
}

function isLiteralCollectionFile(filePath: string): boolean {
  return isTypeScriptSourceFile(filePath) || isJavaScriptFile(filePath);
}

function literalCollectionProblems(filePath: string, text: string): string[] {
  const sourceFile = parsedScript(filePath, text);
  const problems: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isVariableStatement(node) && hasConstModifier(node)) {
      for (const declaration of node.declarationList.declarations) {
        problems.push(...literalCollectionBindingProblems(filePath, declaration));
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return problems;
}

const sortableLiteralPattern = /^[a-z0-9._-]+$/u;

function hasConstModifier(node: ts.VariableStatement): boolean {
  if (node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ConstKeyword) === true) {
    return true;
  }
  return (node.declarationList.flags & ts.NodeFlags.Const) !== 0;
}

function literalCollectionBindingProblems(
  filePath: string,
  declaration: ts.VariableDeclaration,
): readonly string[] {
  if (!ts.isIdentifier(declaration.name) || declaration.initializer == null) {
    return [];
  }
  const binding = declaration.name.text;
  const values = literalStringValues(declaration.initializer);
  if (values == null) {
    return [];
  }
  if (values.length < MIN_SORTABLE_LITERAL_COUNT || !isSortableLiteralList(values)) {
    return [];
  }
  if (isSorted(values)) {
    return [];
  }
  return [`${filePath} ${binding} entries are not sorted: ${values.join(', ')}`];
}

function literalStringValues(initializer: ts.Expression): string[] | null {
  const expression = unwrapConstAssertion(initializer);
  if (ts.isArrayLiteralExpression(expression)) {
    return stringLiteralElements(expression);
  }
  if (!ts.isNewExpression(expression) || expression.arguments == null) {
    return null;
  }
  if (!ts.isIdentifier(expression.expression) || expression.expression.text !== 'Set') {
    return null;
  }
  const argument = expression.arguments[0];
  if (argument == null || !ts.isArrayLiteralExpression(argument)) {
    return null;
  }
  return stringLiteralElements(argument);
}

function unwrapConstAssertion(expression: ts.Expression): ts.Expression {
  if (ts.isAsExpression(expression) || ts.isTypeAssertionExpression(expression)) {
    return unwrapConstAssertion(expression.expression);
  }
  return expression;
}

function stringLiteralElements(node: ts.ArrayLiteralExpression): string[] {
  const values: string[] = [];
  for (const element of node.elements) {
    if (!ts.isStringLiteral(element)) {
      return [];
    }
    values.push(element.text);
  }
  return values;
}

function isSortableLiteralList(values: readonly string[]): boolean {
  if (values.some((value) => value.startsWith('--'))) {
    return false;
  }
  return values.every((value) => sortableLiteralPattern.test(value));
}

function enumMemberProblems(
  filePath: string,
  enumName: string,
  members: readonly ts.EnumMember[],
): string[] {
  const names = members.map((member) => staticPropertyName(member.name));
  if (!isSorted(names)) {
    return [`${filePath} ${enumName} members are not sorted: ${names.join(', ')}`];
  }
  return [];
}

function typeFieldProblems(filePath: string, typeName: string, node: ts.TypeLiteralNode): string[] {
  const names: string[] = [];
  for (const member of node.members) {
    if (!ts.isPropertySignature(member) || member.name == null) {
      return [];
    }
    names.push(staticPropertyName(member.name));
  }
  if (!isSorted(names)) {
    return [`${filePath} ${typeName} fields are not sorted: ${names.join(', ')}`];
  }
  return [];
}

function staticPropertyName(name: ts.PropertyName): string {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
    return name.text;
  }
  return name.getText();
}

function gitignoreProblems(text: string): readonly string[] {
  const entries = text.split('\n').filter((line) => {
    const trimmed = line.trim();
    return trimmed.length > 0 && !trimmed.startsWith('#');
  });
  if (!isSorted(entries)) {
    return ['.gitignore entries are not sorted'];
  }
  return [];
}

function readmeListProblems(text: string): readonly string[] {
  const problems: string[] = [];
  const pattern = /<!-- sort:([a-z0-9-]+) -->/gu;
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    const name = match[0].slice('<!-- sort:'.length, -' -->'.length);
    const bodyStart = text.indexOf(match[0], cursor) + match[0].length;
    cursor = bodyStart;
    const endMarker = `<!-- /sort:${name} -->`;
    const endIndex = text.indexOf(endMarker, bodyStart);
    if (endIndex === -1) {
      problems.push(`README is missing the ${name} sort end marker`);
      continue;
    }
    const items = readmeItems(text.slice(bodyStart, endIndex));
    if (!isSorted(items)) {
      problems.push(`README ${name} is not sorted: ${items.join(', ')}`);
    }
  }
  return problems;
}

function readmeItems(body: string): string[] {
  const items: string[] = [];
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ')) {
      items.push(trimmed.slice(LIST_MARKER_LENGTH).trim());
      continue;
    }
    if (!trimmed.startsWith('|') || trimmed.startsWith('| ---') || trimmed.startsWith('| Source')) {
      continue;
    }
    let cell = '';
    for (const piece of trimmed.replace(/^\|/u, '').split('|')) {
      cell = piece.trim();
      break;
    }
    if (cell.length > 0 && cell !== 'Source') {
      items.push(cell);
    }
  }
  return items;
}

function isSorted(values: readonly string[]): boolean {
  let previous: string | undefined;
  for (const current of values) {
    if (previous != null && previous > current) {
      return false;
    }
    previous = current;
  }
  return true;
}
