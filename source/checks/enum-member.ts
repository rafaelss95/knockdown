export function memberNamed<T extends string>(
  members: ReadonlyArray<T>,
  text: string | null,
): T | null {
  return members.find((member) => member === text) ?? null;
}
