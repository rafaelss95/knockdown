export type BoundValue = number | string | null;

export type Database = {
  batch: (statements: readonly PreparedStatement[]) => Promise<readonly QueryResult[]>;
  prepare: (query: string) => PreparedStatement;
};

export type PreparedStatement = {
  all: () => Promise<QueryResult>;
  bind: (...values: readonly BoundValue[]) => PreparedStatement;
  first: () => Promise<Row | null>;
  run: () => Promise<unknown>;
};

export type QueryResult = { results: readonly Row[] };

export type Row = Readonly<Record<string, unknown>>;
