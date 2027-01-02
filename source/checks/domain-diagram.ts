import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { auditColumns } from '#source/checks/sql-audit-rules';

const DIAGRAM_PATH = 'docs/domain-model.md';
const MIGRATIONS_FOLDER = 'migrations';
const storedTypes: ReadonlyMap<string, string> = new Map([
  ['activities.detail', 'ActivityDetail'],
  ['lot_field_records.value', 'LotFieldValue'],
  ['lot_versions.changed_fields', 'LotField list'],
  ['lot_versions.lot', 'Lot'],
  ['opportunities.lot', 'Lot'],
  ['opportunities.record_reading', 'RecordReading'],
  ['professional_reviews.subjects', 'ReviewSubject list'],
  ['purchase_groups.assumptions', 'GroupAssumptions'],
  ['purchase_groups.saved_search', 'SavedSearch'],
  ['sale_terms.stages', 'AuctionStage list'],
  ['sale_terms_versions.stages', 'AuctionStage list'],
]);
const headerLines = [
  '# Domain model',
  '',
  '`pnpm run diagram` writes this file from the migrations, and `pnpm run check:diagram` fails when it is out of date. Do not edit it by hand.',
  '',
  'Each box is a table of D1 and each line a foreign key, read from the parent to the child. The audit columns (`created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`) are left out. A column that stores JSON names the domain type it holds.',
  '',
] as const;

export function domainDiagram(root: string): string {
  const database = migratedDatabase(root);
  const tables = tableNames(database);
  const entities = tables.map((table) => entityText(database, table));
  const relations = tables.flatMap((table) => relationLines(database, table));
  return [headerLines, ['```mermaid', 'erDiagram'], relations, entities.flat(), ['```', '']]
    .flat()
    .join('\n');
}

export function diagramProblems(root: string): ReadonlyArray<string> {
  const expected = domainDiagram(root);
  const path = join(root, DIAGRAM_PATH);
  const written = existsSync(path) ? readFileSync(path, 'utf8') : '';
  if (written === expected) {
    return unknownStoredTypes(root);
  }
  return [`${DIAGRAM_PATH} is out of date with the migrations; run pnpm run diagram`];
}

export function diagramPath(root: string): string {
  return join(root, DIAGRAM_PATH);
}

function unknownStoredTypes(root: string): ReadonlyArray<string> {
  const database = migratedDatabase(root);
  const problems: string[] = [];
  for (const key of storedTypes.keys()) {
    const [table = '', column = ''] = key.split('.');
    if (!columnsOf(database, table).some((one) => one.name === column)) {
      problems.push(`${key} names a stored type in domain-diagram.ts but no longer exists`);
    }
  }
  return problems;
}

function migratedDatabase(root: string): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  const folder = join(root, MIGRATIONS_FOLDER);
  for (const name of readdirSync(folder).toSorted()) {
    database.exec(readFileSync(join(folder, name), 'utf8'));
  }
  return database;
}

function tableNames(database: DatabaseSync): ReadonlyArray<string> {
  return database
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations' ORDER BY name",
    )
    .all()
    .map((row) => String(row.name));
}

function columnsOf(database: DatabaseSync, table: string): ReadonlyArray<TableColumn> {
  return database
    .prepare(`SELECT name, type, "notnull" AS required, pk FROM pragma_table_info(?)`)
    .all(table)
    .map((row) => ({
      isPrimaryKey: numberFrom(String(row.pk)) > 0,
      isRequired: numberFrom(String(row.required)) === 1,
      name: String(row.name),
      type: String(row.type),
    }));
}

function foreignKeysOf(database: DatabaseSync, table: string): ReadonlyArray<ForeignKey> {
  const keys: ForeignKey[] = [];
  for (const row of database
    .prepare('SELECT "table" AS parent, "from" AS child_column FROM pragma_foreign_key_list(?)')
    .all(table)) {
    const column = String(row.child_column);
    if (isAuditColumn(column)) {
      continue;
    }
    keys.push({ column, parent: String(row.parent) });
  }
  return keys;
}

function entityText(database: DatabaseSync, table: string): ReadonlyArray<string> {
  const foreignColumns = new Set(foreignKeysOf(database, table).map((key) => key.column));
  const lines: string[] = [];
  for (const column of columnsOf(database, table)) {
    if (isAuditColumn(column.name)) {
      continue;
    }
    lines.push(`    ${attributeText(table, column, foreignColumns)}`);
  }
  return [`  ${table} {`, ...lines, '  }'];
}

function attributeText(
  table: string,
  column: TableColumn,
  foreignColumns: ReadonlySet<string>,
): string {
  const keys: string[] = [];
  if (column.isPrimaryKey) {
    keys.push('PK');
  }
  if (foreignColumns.has(column.name)) {
    keys.push('FK');
  }
  const keyText = keys.length === 0 ? '' : ` ${keys.join(', ')}`;
  const stored = storedTypes.get(`${table}.${column.name}`);
  const notes = [
    column.isRequired || column.isPrimaryKey ? null : 'optional',
    stored == null ? null : `JSON ${stored}`,
  ];
  const note = notes.filter((part) => part != null).join(', ');
  const noteText = note.length === 0 ? '' : ` "${note}"`;
  return `${typeText(column.type)} ${column.name}${keyText}${noteText}`;
}

function typeText(type: string): string {
  return type.length === 0 ? 'ANY' : type.toUpperCase();
}

function relationLines(database: DatabaseSync, table: string): ReadonlyArray<string> {
  const columns = columnsOf(database, table);
  const [primaryKey, ...otherPrimaryKeys] = columns.filter((column) => column.isPrimaryKey);
  const columnsByName = new Map(columns.map((column) => [column.name, column]));
  return foreignKeysOf(database, table).map((key) => {
    const column = columnsByName.get(key.column);
    const parentSide = column?.isRequired === true || column?.isPrimaryKey === true ? '||' : '|o';
    const isOnlyKey = otherPrimaryKeys.length === 0 && primaryKey?.name === key.column;
    const childSide = isOnlyKey || isUniqueColumn(database, table, key.column) ? 'o|' : 'o{';
    return `  ${key.parent} ${parentSide}--${childSide} ${table} : "${key.column}"`;
  });
}

function isUniqueColumn(database: DatabaseSync, table: string, column: string): boolean {
  for (const index of database
    .prepare('SELECT name, "unique" AS is_unique FROM pragma_index_list(?)')
    .all(table)) {
    if (numberFrom(String(index.is_unique)) !== 1) {
      continue;
    }
    const [name, ...otherNames] = database
      .prepare('SELECT name FROM pragma_index_info(?)')
      .all(String(index.name))
      .map((row) => String(row.name));
    if (otherNames.length === 0 && name === column) {
      return true;
    }
  }
  return false;
}

function isAuditColumn(name: string): boolean {
  return name === 'is_deleted' || auditColumns.some((column) => column === name);
}

type ForeignKey = { column: string; parent: string };

type TableColumn = { isPrimaryKey: boolean; isRequired: boolean; name: string; type: string };
