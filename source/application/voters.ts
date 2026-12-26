import type { DealMember, Person } from '#source/application/stored-records';
import type { Voter } from '#source/domain/decision';
import type { ShareMode } from '#source/domain/group';
import { shareWeights } from '#source/domain/group';

export function votersFor(
  people: ReadonlyArray<Person>,
  members: ReadonlyArray<DealMember>,
  shareMode: ShareMode,
): ReadonlyArray<Voter> {
  const weights = members.length === 0 ? null : shareWeights(members, shareMode);
  if (weights == null) {
    return people.map((person) => ({ personId: person.id, weight: 1 }));
  }
  const weightByPerson = new Map(
    members.map((member, index) => [member.personId, weights[index] ?? 0]),
  );
  return people.map((person) => ({
    personId: person.id,
    weight: weightByPerson.get(person.id) ?? 0,
  }));
}
