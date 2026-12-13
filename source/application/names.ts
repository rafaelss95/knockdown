import type { Ports } from '#source/application/ports';

export async function namesOf(ports: Ports, groupId: string): Promise<ReadonlyMap<string, string>> {
  const people = await ports.groups.everyone(groupId);
  return new Map(people.map((person) => [person.id, person.displayName]));
}
