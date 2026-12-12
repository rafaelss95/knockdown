export type BoundValue = number | string | null;

export type Database = {
  readonly batch: (statements: readonly PreparedStatement[]) => Promise<unknown>;
  readonly prepare: (query: string) => PreparedStatement;
};

export type PreparedStatement = {
  readonly all: () => Promise<QueryResult>;
  readonly bind: (...values: readonly BoundValue[]) => PreparedStatement;
  readonly first: () => Promise<Row | null>;
  readonly run: () => Promise<unknown>;
};

type QueryResult = { readonly results: readonly Row[] };

export type Row = Readonly<Record<string, unknown>>;
