import type { Opportunity, Person, Ports } from '#source/application/ports.ts';
import type { Lot } from '#source/domain/lot.ts';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';
import { requireGroup, requireOpportunity } from '#source/application/access.ts';
import { memberActivity } from '#source/application/audit.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { isValidSelection, SelectionProblem } from '#source/domain/lot-selection.ts';

export async function selectedOpportunities(
  ports: Ports,
  actor: Person,
  groupId: string,
  opportunityIds: readonly string[],
): Promise<readonly Opportunity[]> {
  const group = await requireGroup(ports, actor.id, groupId);
  if (!isValidSelection(opportunityIds)) {
    throw new ValidationError([SelectionProblem.SELECTION]);
  }
  const opportunities = await ports.opportunities.forGroup(group.id);
  const byId = new Map(opportunities.map((opportunity) => [opportunity.id, opportunity]));
  const selected: Opportunity[] = [];
  for (const opportunityId of opportunityIds) {
    const opportunity = byId.get(opportunityId) ?? null;
    if (opportunity == null) {
      throw new AbsentResourceError(`opportunity ${opportunityId}`);
    }
    selected.push(opportunity);
  }
  return selected;
}

export async function archiveLots(
  ports: Ports,
  actor: Person,
  groupId: string,
  opportunityIds: readonly string[],
): Promise<SelectionResult> {
  const selected = await selectedOpportunities(ports, actor, groupId, opportunityIds);
  const archiving = selected.filter((opportunity) => opportunity.archive == null);
  const now = ports.clock();
  await ports.opportunities.changeArchive({
    activities: archiving.map((opportunity) =>
      memberActivity(actor, opportunity, ActivityKind.LOT_ARCHIVED, now, {}),
    ),
    archive: { archivedAt: now, archivedBy: actor.id },
    opportunityIds: archiving.map((opportunity) => opportunity.id),
    updatedAt: now,
  });
  return { changedCount: archiving.length, keptCount: selected.length - archiving.length };
}

export async function restoreLot(
  ports: Ports,
  actor: Person,
  opportunityId: string,
): Promise<readonly ArchivedLot[]> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  if (opportunity.archive == null) {
    throw new ValidationError([SelectionProblem.ACTIVE]);
  }
  const now = ports.clock();
  await ports.opportunities.changeArchive({
    activities: [memberActivity(actor, opportunity, ActivityKind.LOT_RESTORED, now, {})],
    archive: null,
    opportunityIds: [opportunity.id],
    updatedAt: now,
  });
  return archivedLots(ports, actor, opportunity.groupId);
}

export async function archivedLots(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<readonly ArchivedLot[]> {
  const group = await requireGroup(ports, actor.id, groupId);
  const members = await ports.groups.members(group.id);
  const names = new Map(members.map((person) => [person.id, person.displayName]));
  const archived: ArchivedLot[] = [];
  for (const opportunity of await ports.opportunities.forGroup(group.id)) {
    if (opportunity.archive == null) {
      continue;
    }
    archived.push({
      archivedAt: opportunity.archive.archivedAt,
      archivedByName: names.get(opportunity.archive.archivedBy) ?? '',
      id: opportunity.id,
      lot: opportunity.lot,
    });
  }
  return archived.toSorted((one, other) => other.archivedAt.localeCompare(one.archivedAt));
}

export type ArchivedLot = {
  archivedAt: string;
  archivedByName: string;
  id: string;
  lot: Lot;
};

export type SelectionResult = {
  changedCount: number;
  keptCount: number;
};
