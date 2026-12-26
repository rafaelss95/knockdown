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
    const refuse = (reason: unknown): void => {
      for (const read of reads) {
        read.reject(reason);
      }
    };
    answerReads(database, reads).catch(refuse);
  };
  const resultOf = (statement: PreparedStatement): Promise<QueryResult> =>
    new Promise((resolve, reject) => {
      if (waiting.length === 0) {
        setTimeout(sendWaiting, 0);
      }
      waiting.push({ reject, resolve, statement });
    });
  const gathered = (statement: PreparedStatement): PreparedStatement => {
    const wrapped: PreparedStatement = {
      all: () => resultOf(statement),
      bind: (...values: ReadonlyArray<BoundValue>) => gathered(statement.bind(...values)),
      first: async () => {
        const { results } = await resultOf(statement);
        const [row = null] = results;
        return row;
      },
      run: () => statement.run(),
    };
    originals.set(wrapped, statement);
    return wrapped;
  };
  return {
    batch: (statements) =>
      database.batch(statements.map((statement) => originals.get(statement) ?? statement)),
    prepare: (query) => gathered(database.prepare(query)),
  };
}

async function answerReads(database: Database, reads: ReadonlyArray<WaitingRead>): Promise<void> {
  const results = await batchResults(database, reads);
  await Promise.all(
    reads.map(async (read, index) => {
      const result = results[index];
      if (result != null) {
        read.resolve(result);
        return;
      }
      try {
        read.resolve(await read.statement.all());
      } catch (error) {
        read.reject(error);
      }
    }),
  );
}

async function batchResults(
  database: Database,
  reads: ReadonlyArray<WaitingRead>,
): Promise<ReadonlyArray<QueryResult>> {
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
