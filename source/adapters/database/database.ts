export type BoundValue = number | string | null;

export type Database = {
  batch: (statements: ReadonlyArray<PreparedStatement>) => Promise<ReadonlyArray<QueryResult>>;
  prepare: (query: string) => PreparedStatement;
};

export type PreparedStatement = {
  all: () => Promise<QueryResult>;
  bind: (...values: ReadonlyArray<BoundValue>) => PreparedStatement;
  first: () => Promise<Row | null>;
  run: () => Promise<unknown>;
};

export type QueryResult = { results: ReadonlyArray<Row> };

export type Row = Readonly<Record<string, unknown>>;
