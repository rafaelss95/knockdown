import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { stateNameOf } from '#source/client/texts/sentences';
import { stateCodes } from '#source/domain/place';
import { repositoryRoot } from '#tests/repository-root';

const MINIMUM_PATTERN_TEXT_LENGTH = 4;
const SOURCE_NAME_PATTERN = /\.tsx?$/u;
const TITLE_PATH_PATTERN = /title$/iu;

function clientText(): string {
  const folder = join(repositoryRoot(), 'source', 'client');
  return sourceNames(folder)
    .map((name) => readFileSync(join(folder, name), 'utf8'))
    .join('\n');
}

function sourceNames(folder: string): ReadonlyArray<string> {
  return readdirSync(folder, { encoding: 'utf8', recursive: true }).filter((name) =>
    SOURCE_NAME_PATTERN.test(name),
  );
}

function copyTexts(): ReadonlyArray<CopyText> {
  const objects: Readonly<Record<string, CopySections>> = { copy, screenCopy };
  return Object.entries(objects).flatMap(([objectName, sections]) =>
    Object.entries(sections).flatMap(([group, texts]) =>
      Object.entries(texts).map(([name, text]) => ({
        path: `${objectName}.${group}.${name}`,
        text,
      })),
    ),
  );
}

function isQuestionTitle(entry: CopyText): boolean {
  return TITLE_PATH_PATTERN.test(entry.path) && entry.text.endsWith('?');
}

test('groups every text of the copy under its subject', () => {
  const flat = [Object.entries(copy), Object.entries(screenCopy)]
    .flat()
    .filter(([, texts]) => typeof texts !== 'object');
  expect(flat).toStrictEqual([]);
});

test('keeps each subject in one of the two copy objects', () => {
  const shared = Object.keys(copy).filter((group) => Object.keys(screenCopy).includes(group));
  expect(shared).toStrictEqual([]);
});

test('names an operation in every title and leaves the question to the text', () =>
  expect(copyTexts().filter((entry) => isQuestionTitle(entry))).toStrictEqual([]));

test('uses every text of the copy somewhere in the app', () => {
  const text = clientText();
  const idle = copyTexts().filter(
    (entry) => !new RegExp(`\\b${entry.path.replaceAll('.', String.raw`\.`)}\\b`, 'u').test(text),
  );
  expect(idle).toStrictEqual([]);
});

test('names the visible text of the tests through the copy', async () => {
  const texts = new Set<string>(
    [copyTexts().map((entry) => entry.text), await labelTexts()].flat(),
  );
  const folder = join(repositoryRoot(), 'tests', 'client');
  const found = sourceNames(folder).flatMap((name) =>
    knownTexts(join(folder, name), texts).map((text) => `${name}: ${text}`),
  );
  expect(found).toStrictEqual([]);
});

async function labelTexts(): Promise<ReadonlyArray<string>> {
  const members = [stateCodes, await enumMembers()].flat();
  const groupLabels: object = await import('#source/client/texts/group-labels');
  const lotLabels: object = await import('#source/client/texts/lot-labels');
  const labelModules = [groupLabels, lotLabels] as const;
  const labels: string[] = stateCodes.map((code) => stateNameOf(code));
  for (const label of labelModules.flatMap((labelModule): ReadonlyArray<unknown> =>
    Object.values(labelModule),
  )) {
    if (!isLabelFunction(label)) {
      continue;
    }
    labels.push(...labelsOf(label, members));
  }
  return [labels, Object.values(problemTexts)].flat();
}

async function enumMembers(): Promise<ReadonlyArray<string>> {
  const folder = join(repositoryRoot(), 'source', 'domain');
  const members: string[] = [];
  for (const name of readdirSync(folder)) {
    const domainModule: unknown = await import(join(folder, name));
    if (typeof domainModule !== 'object' || domainModule == null) {
      continue;
    }
    for (const value of Object.values(domainModule)) {
      if (!isEnumObject(value)) {
        continue;
      }
      members.push(...Object.values(value));
    }
  }
  return members;
}

function isLabelFunction(value: unknown): value is (member: string) => unknown {
  return typeof value === 'function';
}

function labelsOf(
  label: (member: string) => unknown,
  members: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const labels: string[] = [];
  for (const member of members) {
    const text = label(member);
    if (typeof text !== 'string' || text.length === 0 || members.includes(text)) {
      continue;
    }
    labels.push(text);
  }
  return labels;
}

function isEnumObject(value: unknown): value is Readonly<Record<string, string>> {
  if (typeof value !== 'object' || value == null || Array.isArray(value)) {
    return false;
  }
  const members: ReadonlyArray<unknown> = Object.values(value);
  return members.length > 0 && members.every((member) => typeof member === 'string');
}

function namesKnownText(pattern: string, texts: ReadonlySet<string>): boolean {
  const words = pattern.normalize('NFC');
  return [...texts].some(
    (text) => text.length >= MINIMUM_PATTERN_TEXT_LENGTH && words.includes(text),
  );
}

function isRoleOrModule(node: ts.StringLiteralLike): boolean {
  const { parent } = node;
  if (ts.isImportDeclaration(parent) || ts.isExternalModuleReference(parent)) {
    return true;
  }
  if (!ts.isCallExpression(parent)) {
    return false;
  }
  const [firstArgument] = parent.arguments;
  if (firstArgument !== node) {
    return false;
  }
  const callee = parent.expression;
  const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : callee.getText();
  return name.endsWith('ByRole') || name.endsWith('AllByRole');
}

function knownTexts(path: string, texts: ReadonlySet<string>): ReadonlyArray<string> {
  const source = ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node) && texts.has(node.text) && !isRoleOrModule(node)) {
      found.push(node.text);
    }
    if (ts.isRegularExpressionLiteral(node) && namesKnownText(node.text, texts)) {
      found.push(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

type CopySections = Readonly<Record<string, Readonly<Record<string, string>>>>;

type CopyText = { path: string; text: string };
