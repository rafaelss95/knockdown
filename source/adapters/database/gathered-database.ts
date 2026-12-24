import type {
  BoundValue,
  Database,
  PreparedStatement,
  QueryResult,
} from '#source/adapters/database/database';

export function gatheredDatabase(database: Database): Database {
  const originals = new WeakMap<PreparedStatement, PreparedStatement>();
  let waiting: WaitingRead[] = [];
  const sendWaiting = (): void => {
    const reads = waiting;
    waiting = [];
    void answerReads(database, reads);
  };
  const resultOf = async (statement: PreparedStatement): Promise<QueryResult> =>
    new Promise((resolve, reject) => {
      if (waiting.length === 0) {
        setTimeout(sendWaiting, 0);
      }
      waiting.push({ reject, resolve, statement });
    });
  const gathered = (statement: PreparedStatement): PreparedStatement => {
    const wrapped: PreparedStatement = {
      all: async () => resultOf(statement),
      bind: (...values: readonly BoundValue[]) => gathered(statement.bind(...values)),
      first: async () => {
        const { results } = await resultOf(statement);
        return results[0] ?? null;
      },
      run: async () => statement.run(),
    };
    originals.set(wrapped, statement);
    return wrapped;
  };
  return {
    batch: async (statements) =>
      database.batch(statements.map((statement) => originals.get(statement) ?? statement)),
    prepare: (query) => gathered(database.prepare(query)),
  };
}

async function answerReads(database: Database, reads: readonly WaitingRead[]): Promise<void> {
  const results = await batchResults(database, reads);
  await Promise.all(
    reads.map(async (read, index) => {
      const result = results[index];
      if (result != null) {
        read.resolve(result);
        return;
      }
      await read.statement.all().then(read.resolve, read.reject);
    }),
  );
}

async function batchResults(
  database: Database,
  reads: readonly WaitingRead[],
): Promise<readonly QueryResult[]> {
  if (reads.length === 1) {
    return [];
  }
  try {
    return await database.batch(reads.map((read) => read.statement));
  } catch {
    return [];
  }
}

type WaitingRead = {
  reject: (reason: unknown) => void;
  resolve: (result: QueryResult) => void;
  statement: PreparedStatement;
};
