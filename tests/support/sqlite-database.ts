import type {
  BoundValue,
  Database,
  PreparedStatement,
  Row,
} from "#source/adapters/database/database.ts";
import { repositoryRoot } from "#tests/repository-root.ts";

const { readdirSync, readFileSync } = process.getBuiltinModule("node:fs");
const { join } = process.getBuiltinModule("node:path");
const { DatabaseSync } = process.getBuiltinModule("node:sqlite");

export function sqliteDatabase(): Database {
  const database = new DatabaseSync(":memory:");
  database.exec("PRAGMA foreign_keys = ON");
  const folder = join(repositoryRoot(), "migrations");
  for (const name of readdirSync(folder).toSorted()) {
    database.exec(readFileSync(join(folder, name), "utf8"));
  }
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
      database.exec("BEGIN");
      try {
        for (const item of statements) {
          const source = queries.get(item);
          if (source != null) {
            database.prepare(source.query).run(...source.values);
          }
        }
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
    prepare: (query) => statement(query, []),
  };
}

function toRow(row: object): Row {
  return Object.fromEntries(Object.entries(row));
}

type StatementSource = {
  query: string;
  values: readonly BoundValue[];
};
