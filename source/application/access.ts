import type { Opportunity, Ports, PurchaseGroup } from '#source/application/ports.ts';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';

export async function requireGroup(
  ports: Ports,
  personId: string,
  groupId: string,
): Promise<PurchaseGroup> {
  const groups = await ports.groups.forPerson(personId);
  const group = groups.find((item) => item.id === groupId) ?? null;
  if (group == null) {
    throw new AbsentResourceError(`group ${groupId}`);
  }
  return group;
}

export async function requireOpportunity(
  ports: Ports,
  personId: string,
  opportunityId: string,
): Promise<Opportunity> {
  const opportunity = await ports.opportunities.find(opportunityId);
  if (opportunity == null) {
    throw new AbsentResourceError(`opportunity ${opportunityId}`);
  }
  await requireGroup(ports, personId, opportunity.groupId);
  return opportunity;
}
