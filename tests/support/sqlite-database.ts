import type {
  BoundValue,
  Database,
  PreparedStatement,
  Row,
} from '#source/adapters/database/database';
import { repositoryRoot } from '#tests/repository-root';

const { readdirSync, readFileSync } = process.getBuiltinModule('node:fs');
const { join } = process.getBuiltinModule('node:path');
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
const openDatabases = new Set<InstanceType<typeof DatabaseSync>>();
const auditColumns = ['created_at', 'created_by', 'updated_at', 'updated_by'] as const;
const automaticAuthors: Readonly<Record<string, string>> = {
  activities: 'is_automatic = 1',
  opportunities:
    'created_by IS NOT NULL AND EXISTS (SELECT 1 FROM activities WHERE activities.opportunity_id = opportunities.id AND activities.is_automatic = 1 AND activities.created_at = opportunities.updated_at)',
};

export function auditGaps(): readonly string[] {
  const gaps = [...openDatabases].flatMap((database) => databaseGaps(database));
  openDatabases.clear();
  return gaps;
}

export function migratedColumns(): ReadonlyMap<string, readonly string[]> {
  const database = migratedDatabase();
  return new Map(
    tableNames(database).map((table) => [
      table,
      database
        .prepare(`SELECT * FROM ${table}`)
        .columns()
        .map((column) => column.name),
    ]),
  );
}

export function sqliteDatabase(): Database {
  const database = migratedDatabase();
  openDatabases.add(database);
  const queries = new WeakMap<PreparedStatement, StatementSource>();
  const statement = (query: string, values: readonly BoundValue[]): PreparedStatement => {
    const prepared: PreparedStatement = {
      all: async () => ({
        results: database
          .prepare(query)
          .all(...values)
          .map((row) => toRow(row)),
      }),
      bind: (...next) => statement(query, next),
      first: async () => {
        const row = database.prepare(query).get(...values);
        return row == null ? null : toRow(row);
      },
      run: async () => database.prepare(query).run(...values),
    };
    queries.set(prepared, { query, values });
    return prepared;
  };
  return {
    batch: async (statements) => {
      database.exec('BEGIN');
      try {
        for (const item of statements) {
          const source = queries.get(item);
          if (source != null) {
            database.prepare(source.query).run(...source.values);
          }
        }
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
    prepare: (query) => statement(query, []),
  };
}

function databaseGaps(database: InstanceType<typeof DatabaseSync>): readonly string[] {
  const gaps: string[] = [];
  for (const table of tableNames(database)) {
    for (const column of auditColumns) {
      const count = emptyCount(database, table, column);
      if (count === 0) {
        continue;
      }
      gaps.push(`${table}.${column} is empty in ${String(count)} rows`);
    }
  }
  return gaps;
}

function emptyCount(
  database: InstanceType<typeof DatabaseSync>,
  table: string,
  column: string,
): number {
  const automatic = column.endsWith('_by') ? automaticAuthors[table] : undefined;
  const exception = automatic == null ? '' : ` AND NOT (${automatic})`;
  const row = database
    .prepare(`SELECT COUNT(*) AS count FROM ${table} WHERE ${column} IS NULL${exception}`)
    .get();
  return Number(row?.count ?? 0);
}

function migratedDatabase(): InstanceType<typeof DatabaseSync> {
  const database = new DatabaseSync(':memory:');
  database.exec('PRAGMA foreign_keys = ON');
  const folder = join(repositoryRoot(), 'migrations');
  for (const name of readdirSync(folder).toSorted()) {
    database.exec(readFileSync(join(folder, name), 'utf8'));
  }
  return database;
}

function tableNames(database: InstanceType<typeof DatabaseSync>): readonly string[] {
  return database
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    )
    .all()
    .map((row) => String(row.name));
}

function toRow(row: object): Row {
  return Object.fromEntries(Object.entries(row));
}

type StatementSource = { readonly query: string; readonly values: readonly BoundValue[] };
