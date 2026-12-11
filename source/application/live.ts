import type { Ports } from '#source/application/ports';

export async function groupMatesOf(ports: Ports, email: string): Promise<readonly string[]> {
  const person = await ports.people.findByEmail(email);
  if (person == null) {
    return [];
  }
  const groups = await ports.groups.forPerson(person.id);
  const mates = await membersOf(
    ports,
    groups.map((group) => group.id),
  );
  mates.delete(person.id);
  return [...mates];
}

export async function everyMember(ports: Ports): Promise<readonly string[]> {
  const groups = await ports.groups.all();
  const members = await membersOf(
    ports,
    groups.map((group) => group.id),
  );
  return [...members];
}

export async function personIdOf(ports: Ports, email: string): Promise<string | null> {
  const person = await ports.people.findByEmail(email);
  return person?.id ?? null;
}

async function membersOf(ports: Ports, groupIds: readonly string[]): Promise<Set<string>> {
  const members = new Set<string>();
  for (const groupId of groupIds) {
    for (const member of await ports.groups.members(groupId)) {
      members.add(member.id);
    }
  }
  return members;
}
