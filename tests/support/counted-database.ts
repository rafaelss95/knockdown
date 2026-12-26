import type { Database, PreparedStatement, QueryResult } from '#source/adapters/database/database';

export function countedDatabase(database: Database): CountedDatabase {
  const counter = { queryCount: 0 };
  const originals = new WeakMap<PreparedStatement, PreparedStatement>();
  const counted = (statement: PreparedStatement): PreparedStatement => {
    const wrapped: PreparedStatement = {
      all: () => {
        counter.queryCount += 1;
        return statement.all();
      },
      bind: (...values) => counted(statement.bind(...values)),
      first: () => {
        counter.queryCount += 1;
        return statement.first();
      },
      run: () => {
        counter.queryCount += 1;
        return statement.run();
      },
    };
    originals.set(wrapped, statement);
    return wrapped;
  };
  return {
    counter,
    database: {
      batch: (statements): Promise<ReadonlyArray<QueryResult>> => {
        counter.queryCount += 1;
        return database.batch(statements.map((each) => originals.get(each) ?? each));
      },
      prepare: (query) => counted(database.prepare(query)),
    },
  };
}

export async function queriesOf(
  counter: QueryCounter,
  work: () => Promise<unknown>,
): Promise<number> {
  const before = counter.queryCount;
  await work();
  return counter.queryCount - before;
}

type CountedDatabase = { counter: QueryCounter; database: Database };

export type QueryCounter = { queryCount: number };
