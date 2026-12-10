import type { Database } from '#source/adapters/database/database.ts';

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

type CountedDatabase = {
  counter: QueryCounter;
  database: Database;
};

type QueryCounter = {
  queryCount: number;
};
