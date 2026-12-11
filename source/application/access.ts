import type { Opportunity, Ports, PurchaseGroup } from '#source/application/ports.ts';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { GroupRole, GroupSettingsProblem } from '#source/domain/group.ts';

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

export async function requireAdmin(
  ports: Ports,
  personId: string,
  groupId: string,
): Promise<PurchaseGroup> {
  const group = await requireGroup(ports, personId, groupId);
  if (!(await isGroupAdmin(ports, personId, group.id))) {
    throw new ValidationError([GroupSettingsProblem.ADMIN_ONLY]);
  }
  return group;
}

export async function isGroupAdmin(
  ports: Ports,
  personId: string,
  groupId: string,
): Promise<boolean> {
  const members = await ports.groups.members(groupId);
  return members.some((member) => member.id === personId && member.role === GroupRole.ADMIN);
}
