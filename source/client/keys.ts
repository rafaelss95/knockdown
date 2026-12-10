export function contentKey(value: unknown): string {
  return JSON.stringify(value) ?? '';
}
