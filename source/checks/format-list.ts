const listFormat = new Intl.ListFormat('en-US', { type: 'disjunction' });

export function formatList(values: ReadonlyArray<string>): string {
  return listFormat.format(values);
}
