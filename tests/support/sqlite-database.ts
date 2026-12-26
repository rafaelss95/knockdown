import type {
  BoundValue,
  Database,
  PreparedStatement,
  QueryResult,
  Row,
} from '#source/adapters/database/database';
import { repositoryRoot } from '#tests/repository-root';

const { readdirSync, readFileSync } = process.getBuiltinModule('node:fs');
const nodePath = process.getBuiltinModule('node:path');
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
let schema: string | null = null;
const openDatabases = new Set<InstanceType<typeof DatabaseSync>>();
const auditColumns = ['created_at', 'created_by', 'updated_at', 'updated_by'] as const;
const automaticAuthors: Readonly<Record<string, string>> = {
  activities: 'is_automatic = 1',
  opportunities:
    'created_by IS NOT NULL AND EXISTS (SELECT 1 FROM activities WHERE activities.opportunity_id = opportunities.id AND activities.is_automatic = 1 AND activities.created_at = opportunities.updated_at)',
};

export function auditGaps(): ReadonlyArray<string> {
  const gaps = [...openDatabases].flatMap((database) => databaseGaps(database));
  openDatabases.clear();
  return gaps;
}

export function migratedColumns(): ReadonlyMap<string, ReadonlyArray<string>> {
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

export function plannedDatabase(): PlannedDatabase {
  const plans: QueryPlan[] = [];
  const database = sqliteDatabase((sqlite, query, values) => {
    plans.push({
      query,
      steps: sqlite
        .prepare(`EXPLAIN QUERY PLAN ${query}`)
        .all(...values)
        .map((row) => String(row.detail)),
    });
  });
  return { database, plans };
}

export function sqliteDatabase(observe?: QueryObserver): Database {
  const database = migratedDatabase();
  openDatabases.add(database);
  const queries = new WeakMap<PreparedStatement, StatementSource>();
  const rowsOf = ({ query, values }: StatementSource): QueryResult => {
    observe?.(database, query, values);
    const rows = database.prepare(query).all(...values);
    return { results: rows.map((row) => toRow(row)) };
  };
  const statement = (query: string, values: ReadonlyArray<BoundValue>): PreparedStatement => {
    const prepared: PreparedStatement = {
      all: () => Promise.resolve(rowsOf({ query, values })),
      bind: (...next) => statement(query, next),
      first: () => {
        observe?.(database, query, values);
        const row = database.prepare(query).get(...values);
        return Promise.resolve(row == null ? null : toRow(row));
      },
      run: () => Promise.resolve(database.prepare(query).run(...values)),
    };
    queries.set(prepared, { query, values });
    return prepared;
  };
  return {
    batch: (statements) =>
      new Promise((resolve) => {
        resolve(
          inTransaction(database, () =>
            statements.flatMap((item) => {
              const source = queries.get(item);
              return source == null ? [] : [rowsOf(source)];
            }),
          ),
        );
      }),
    prepare: (query) => statement(query, []),
  };
}

function inTransaction(
  database: InstanceType<typeof DatabaseSync>,
  answersOf: () => ReadonlyArray<QueryResult>,
): ReadonlyArray<QueryResult> {
  database.exec('BEGIN');
  try {
    const answers = answersOf();
    database.exec('COMMIT');
    return answers;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function databaseGaps(database: InstanceType<typeof DatabaseSync>): ReadonlyArray<string> {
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
  schema ??= migratedSchema();
  database.exec(schema);
  return database;
}

function migratedSchema(): string {
  const database = new DatabaseSync(':memory:');
  database.exec('PRAGMA foreign_keys = ON');
  const folder = nodePath.join(repositoryRoot(), 'migrations');
  for (const name of readdirSync(folder).toSorted()) {
    database.exec(readFileSync(nodePath.join(folder, name), 'utf8'));
  }
  const filled = tableNames(database).filter(
    (table) => database.prepare(`SELECT 1 FROM ${table} LIMIT 1`).get() != null,
  );
  if (filled.length > 0) {
    throw new FilledTableError(
      `The test databases copy no rows, and a migration fills ${filled.join(', ')}.`,
    );
  }
  return schemaOf(database);
}

function schemaOf(database: InstanceType<typeof DatabaseSync>): string {
  return database
    .prepare(
      "SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type <> 'table', rowid",
    )
    .all()
    .map((row) => `${String(row.sql)};`)
    .join('\n');
}

function tableNames(database: InstanceType<typeof DatabaseSync>): ReadonlyArray<string> {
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

type PlannedDatabase = { database: Database; plans: ReadonlyArray<QueryPlan> };

type QueryObserver = (
  sqlite: InstanceType<typeof DatabaseSync>,
  query: string,
  values: ReadonlyArray<BoundValue>,
) => void;

type QueryPlan = { query: string; steps: ReadonlyArray<string> };

type StatementSource = { query: string; values: ReadonlyArray<BoundValue> };

class FilledTableError extends Error {
  override name = 'FilledTableError';
}
