import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { screenCopy } from '#source/client/texts/screen-copy';
import { repositoryRoot } from '#tests/repository-root';

function clientText(): string {
  const folder = join(repositoryRoot(), 'source', 'client');
  const texts: string[] = [];
  for (const name of readdirSync(folder, { encoding: 'utf8', recursive: true })) {
    if (!/\.tsx?$/u.test(name)) {
      continue;
    }
    texts.push(readFileSync(join(folder, name), 'utf8'));
  }
  return texts.join('\n');
}

function copyTexts(): readonly CopyText[] {
  const objects: readonly CopyObject[] = [
    { name: 'copy', sections: copy },
    { name: 'screenCopy', sections: screenCopy },
  ];
  return objects.flatMap((object) =>
    Object.entries(object.sections).flatMap(([group, texts]) =>
      Object.entries(texts).map(([name, text]) => ({
        path: `${object.name}.${group}.${name}`,
        text,
      })),
    ),
  );
}

test('groups every text of the copy under its subject', () => {
  const flat = [Object.entries(copy), Object.entries(screenCopy)]
    .flat()
    .filter(([, texts]) => typeof texts !== 'object');
  expect(flat).toEqual([]);
});

test('keeps each subject in one of the two copy objects', () => {
  const shared = Object.keys(copy).filter((group) => Object.keys(screenCopy).includes(group));
  expect(shared).toEqual([]);
});

test('names an operation in every title and leaves the question to the text', () => {
  const questions = copyTexts().filter(
    (entry) => /title$/iu.test(entry.path) && entry.text.endsWith('?'),
  );
  expect(questions).toEqual([]);
});

test('uses every text of the copy somewhere in the app', () => {
  const text = clientText();
  const idle = copyTexts().filter(
    (entry) => !new RegExp(`\\b${entry.path.replaceAll('.', '\\.')}\\b`, 'u').test(text),
  );
  expect(idle).toEqual([]);
});

test('names the visible text of the tests through the copy', () => {
  const texts = new Set<string>(copyTexts().map((entry) => entry.text));
  const folder = join(repositoryRoot(), 'tests', 'client');
  const found: string[] = [];
  for (const name of readdirSync(folder, { encoding: 'utf8', recursive: true })) {
    if (!/\.tsx?$/u.test(name)) {
      continue;
    }
    const source = ts.createSourceFile(
      name,
      readFileSync(join(folder, name), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      name.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const visit = (node: ts.Node): void => {
      if (ts.isStringLiteralLike(node) && texts.has(node.text) && !isRoleOrModule(node)) {
        found.push(`${name}: ${node.text}`);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  expect(found).toEqual([]);
});

function isRoleOrModule(node: ts.StringLiteralLike): boolean {
  const { parent } = node;
  if (ts.isImportDeclaration(parent) || ts.isExternalModuleReference(parent)) {
    return true;
  }
  if (!ts.isCallExpression(parent) || parent.arguments[0] !== node) {
    return false;
  }
  const callee = parent.expression;
  const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : callee.getText();
  return name.endsWith('ByRole') || name.endsWith('AllByRole');
}

type CopyObject = { name: string; sections: CopySections };

type CopySections = Readonly<Record<string, Readonly<Record<string, string>>>>;

type CopyText = { path: string; text: string };
