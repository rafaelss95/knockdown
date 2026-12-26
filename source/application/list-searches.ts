import type { Ports, StoredListSearch } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import type { ListSearch } from '#source/domain/list-search';
import { requireGroup } from '#source/application/access';
import { auditStamp } from '#source/application/audit';
import { ValidationError } from '#source/application/validation-error';
import { listSearchProblems } from '#source/domain/list-search';

export async function listSearchesOf(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<ReadonlyArray<StoredListSearch>> {
  const group = await requireGroup(ports, actor.id, groupId);
  return ports.listSearches.forPerson(group.id, actor.id);
}

export async function saveListSearch(
  ports: Ports,
  actor: Person,
  groupId: string,
  search: ListSearch,
): Promise<ReadonlyArray<StoredListSearch>> {
  const group = await requireGroup(ports, actor.id, groupId);
  const cleaned = { name: search.name.trim(), query: search.query.trim() };
  const problems = listSearchProblems(cleaned);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  await ports.listSearches.save(
    group.id,
    actor.id,
    { id: ports.identifiers(), search: cleaned },
    auditStamp(ports, actor),
  );
  return ports.listSearches.forPerson(group.id, actor.id);
}

export async function removeListSearch(
  ports: Ports,
  actor: Person,
  groupId: string,
  searchId: string,
): Promise<ReadonlyArray<StoredListSearch>> {
  const group = await requireGroup(ports, actor.id, groupId);
  await ports.listSearches.remove(group.id, actor.id, searchId, auditStamp(ports, actor));
  return ports.listSearches.forPerson(group.id, actor.id);
}
