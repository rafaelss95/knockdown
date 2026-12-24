const listFormat = new Intl.ListFormat('en-US', { type: 'disjunction' });

export function formatList(values: readonly string[]): string {
  return listFormat.format(values);
}
