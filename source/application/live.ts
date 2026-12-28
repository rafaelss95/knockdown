import type { Ports } from '#source/application/ports';
import { isAllowedIn } from '#source/application/access-emails';

export async function groupMatesOf(ports: Ports, email: string): Promise<ReadonlyArray<string>> {
  const person = await ports.people.findByEmail(email);
  if (person == null) {
    return [];
  }
  const membersByGroup = await ports.groups.fellowMembers(person.id);
  const mates = new Set([...membersByGroup.values()].flat().map((member) => member.id));
  mates.delete(person.id);
  return [...mates];
}

export async function everyMember(ports: Ports): Promise<ReadonlyArray<string>> {
  const groups = await ports.groups.all();
  const members = await Promise.all(groups.map((group) => ports.groups.members(group.id)));
  return [...new Set(members.flat().map((member) => member.id))];
}

export async function personIdOf(ports: Ports, email: string): Promise<string | null> {
  const [isAllowed, person] = await Promise.all([
    isAllowedIn(ports, email),
    ports.people.findByEmail(email),
  ]);
  return isAllowed ? (person?.id ?? null) : null;
}
