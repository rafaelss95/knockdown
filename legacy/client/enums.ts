export function enumValue<T extends string>(members: readonly T[], text: string): T | null {
  return members.find((member) => member === text) ?? null;
}
