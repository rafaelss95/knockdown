import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { repositoryRoot } from '#tests/repository-root';

const internalReference = /\b(?:FR|NFR|D)-\d+\b|§\d/u;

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
  return Object.entries(copy).flatMap(([group, texts]) =>
    Object.entries(texts).map(([name, text]) => ({ path: `${group}.${name}`, text })),
  );
}

test('groups every text of the copy under its subject', () => {
  const flat = Object.entries(copy).filter(([, texts]) => typeof texts !== 'object');
  expect(flat).toEqual([]);
});

test('uses every text of the copy somewhere in the app', () => {
  const text = clientText();
  const idle = copyTexts().filter(
    (entry) => !new RegExp(`\\bcopy\\.${entry.path.replace('.', '\\.')}\\b`, 'u').test(text),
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

test('keeps internal decision references out of the visible text', () => {
  const text = readFileSync(join(repositoryRoot(), 'source/client/copy.ts'), 'utf8');
  const lines = text.split('\n').filter((line) => internalReference.test(line));
  expect(lines).toEqual([]);
});

type CopyText = {
  path: string;
  text: string;
};
