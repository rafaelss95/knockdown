import type { InferOutput } from 'valibot';
import { number, object } from 'valibot';
import type { Ports } from '#source/application/ports';
import type { Opportunity, Person } from '#source/application/stored-records';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { requireGroup } from '#source/application/access';
import { memberActivity } from '#source/application/audit';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { isValidSelection, SelectionProblem } from '#source/domain/lot-selection';

export async function selectedOpportunities(
  ports: Ports,
  actor: Person,
  groupId: string,
  opportunityIds: ReadonlyArray<string>,
): Promise<ReadonlyArray<Opportunity>> {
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
  opportunityIds: ReadonlyArray<string>,
): Promise<SelectionResult> {
  const selected = await selectedOpportunities(ports, actor, groupId, opportunityIds);
  const archiving = selected.filter((opportunity) => opportunity.archive == null);
  const now = ports.clock();
  await ports.opportunities.changeArchive({
    activities: archiving.map((opportunity) =>
      memberActivity(actor, opportunity, {
        createdAt: now,
        entries: {},
        kind: ActivityKind.LOT_ARCHIVED,
      }),
    ),
    archive: { archivedAt: now, archivedBy: actor.id },
    opportunityIds: archiving.map((opportunity) => opportunity.id),
    stamp: { at: now, by: actor.id },
  });
  return { changedCount: archiving.length, keptCount: selected.length - archiving.length };
}

export async function restoreLots(
  ports: Ports,
  actor: Person,
  groupId: string,
  opportunityIds: ReadonlyArray<string>,
): Promise<SelectionResult> {
  const selected = await selectedOpportunities(ports, actor, groupId, opportunityIds);
  const restoring = selected.filter((opportunity) => opportunity.archive != null);
  const now = ports.clock();
  await ports.opportunities.changeArchive({
    activities: restoring.map((opportunity) =>
      memberActivity(actor, opportunity, {
        createdAt: now,
        entries: {},
        kind: ActivityKind.LOT_RESTORED,
      }),
    ),
    archive: null,
    opportunityIds: restoring.map((opportunity) => opportunity.id),
    stamp: { at: now, by: actor.id },
  });
  return { changedCount: restoring.length, keptCount: selected.length - restoring.length };
}

export const selectionResultSchema = object({ changedCount: number(), keptCount: number() });

export type SelectionResult = InferOutput<typeof selectionResultSchema>;
