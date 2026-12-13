import type { Ports } from '#source/application/ports';

export async function namesFor(
  ports: Ports,
  groupId: string,
  personIds: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  const people = await ports.groups.everyone(groupId);
  const names = new Map(people.map((person) => [person.id, person.displayName]));
  const missingIds = [...new Set(personIds)].filter((personId) => !names.has(personId));
  if (missingIds.length === 0) {
    return names;
  }
  for (const person of await ports.people.named(missingIds)) {
    names.set(person.id, person.displayName);
  }
  return names;
}
