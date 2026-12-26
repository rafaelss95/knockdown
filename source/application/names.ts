import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';

export async function namesAmong(
  ports: Ports,
  people: ReadonlyArray<Person>,
  personIds: ReadonlyArray<string>,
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
