import type { Person, Ports } from '#source/application/ports';

export async function namesFor(
  ports: Ports,
  groupId: string,
  personIds: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  return namesAmong(ports, await ports.groups.everyone(groupId), personIds);
}

export async function namesAmong(
  ports: Ports,
  people: readonly Person[],
  personIds: readonly string[],
): Promise<ReadonlyMap<string, string>> {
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
