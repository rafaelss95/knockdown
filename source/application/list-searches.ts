import type { Person, Ports, StoredListSearch } from '#source/application/ports';
import type { ListSearch } from '#source/domain/list-search';
import { requireGroup } from '#source/application/access';
import { auditStamp } from '#source/application/audit';
import { ValidationError } from '#source/application/validation-error';
import { listSearchProblems } from '#source/domain/list-search';

export async function listSearchesOf(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<readonly StoredListSearch[]> {
  const group = await requireGroup(ports, actor.id, groupId);
  return ports.listSearches.forPerson(group.id, actor.id);
}

export async function saveListSearch(
  ports: Ports,
  actor: Person,
  groupId: string,
  search: ListSearch,
): Promise<readonly StoredListSearch[]> {
  const group = await requireGroup(ports, actor.id, groupId);
  const cleaned = { name: search.name.trim(), query: search.query.trim() };
  const problems = listSearchProblems(cleaned);
  if (problems.length > 0) {
    throw new ValidationError(problems);
  }
  await ports.listSearches.save({
    createdAt: ports.clock(),
    groupId: group.id,
    id: ports.identifiers(),
    personId: actor.id,
    search: cleaned,
  });
  return ports.listSearches.forPerson(group.id, actor.id);
}

export async function removeListSearch(
  ports: Ports,
  actor: Person,
  groupId: string,
  searchId: string,
): Promise<readonly StoredListSearch[]> {
  const group = await requireGroup(ports, actor.id, groupId);
  await ports.listSearches.remove(group.id, actor.id, searchId, auditStamp(ports, actor));
  return ports.listSearches.forPerson(group.id, actor.id);
}
