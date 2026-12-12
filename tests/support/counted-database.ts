import type { Database } from '#source/adapters/database/database';

export function countedDatabase(database: Database): CountedDatabase {
  const counter = { queryCount: 0 };
  return {
    counter,
    database: {
      batch: async (statements) => database.batch(statements),
      prepare: (query) => {
        counter.queryCount += 1;
        return database.prepare(query);
      },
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

type CountedDatabase = { readonly counter: QueryCounter; readonly database: Database };

type QueryCounter = { readonly queryCount: number };
