const pairCount = 2;

export function formatList(values: readonly string[]): string {
  if (values.length === 0) {
    return "";
  }
  if (values.length === 1) {
    return values[0] ?? "";
  }
  if (values.length === pairCount) {
    return `${values[0]} or ${values[1]}`;
  }
  const last = values[values.length - 1] ?? "";
  const head = values.slice(0, -1).join(", ");
  return `${head}, or ${last}`;
}
