export function exactOrNull(value: number | null): number | null {
  return Number.isSafeInteger(value) ? value : null;
}
