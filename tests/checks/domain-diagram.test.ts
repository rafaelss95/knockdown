import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { diagramPath, diagramProblems, domainDiagram } from '#source/checks/domain-diagram';
import { repositoryRoot } from '#tests/repository-root';
import { writeTree } from '#tests/temporary-files';

const MIGRATION = `
CREATE TABLE people (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL);
CREATE TABLE groups (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_by TEXT REFERENCES people (id));
CREATE TABLE members (
  group_id TEXT NOT NULL REFERENCES groups (id),
  person_id TEXT NOT NULL REFERENCES people (id),
  PRIMARY KEY (group_id, person_id)
);
CREATE TABLE notes (group_id TEXT PRIMARY KEY REFERENCES groups (id), text TEXT);
CREATE TABLE tasks (id TEXT PRIMARY KEY, owner_id TEXT REFERENCES people (id), code TEXT NOT NULL UNIQUE);
CREATE TABLE badges (id TEXT PRIMARY KEY, holder_id TEXT NOT NULL UNIQUE REFERENCES people (id));
`;

test('draws every table and foreign key with its cardinality and leaves the audit columns out', () => {
  const root = writeTree({ 'migrations/0001_start.sql': MIGRATION });
  const diagram = domainDiagram(root);
  expect(diagram).toContain('```mermaid\nerDiagram\n');
  expect(diagram).toContain('  groups ||--o{ members : "group_id"');
  expect(diagram).toContain('  groups ||--o| notes : "group_id"');
  expect(diagram).toContain('  people |o--o{ tasks : "owner_id"');
  expect(diagram).toContain('  people ||--o| badges : "holder_id"');
  expect(diagram).toContain('    TEXT group_id PK, FK\n    TEXT person_id PK, FK');
  expect(diagram).toContain('    TEXT text "optional"');
  expect(diagram).not.toContain('TEXT created_at');
  expect(diagram).not.toContain('people |o--o{ groups');
});

test('fails when the written diagram differs from the migrations', () => {
  const root = writeTree({ 'docs/domain-model.md': 'old', 'migrations/0001_start.sql': MIGRATION });
  expect(diagramProblems(root)).toStrictEqual([
    'docs/domain-model.md is out of date with the migrations; run pnpm run diagram',
  ]);
});

test('keeps the diagram of the repository up to date and every stored type on a real column', () => {
  const root = repositoryRoot();
  expect(readFileSync(diagramPath(root), 'utf8')).toBe(domainDiagram(root));
  expect(diagramProblems(root)).toStrictEqual([]);
  expect(domainDiagram(root)).toContain('TEXT lot "JSON Lot"');
});

test('names a stored type whose column is gone', () => {
  const root = writeTree({ 'migrations/0001_start.sql': MIGRATION });
  const written = writeTree({
    'docs/domain-model.md': domainDiagram(root),
    'migrations/0001_start.sql': MIGRATION,
  });
  expect(diagramProblems(written)).toContain(
    'opportunities.lot names a stored type in domain-diagram.ts but no longer exists',
  );
});
