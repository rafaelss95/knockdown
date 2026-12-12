export function memberNamed<T extends string>(
  members: readonly T[],
  text: string | null,
): T | null {
  return members.find((member) => member === text) ?? null;
}
