import type { Ports } from '#source/application/ports';
import type { Opportunity, PurchaseGroup } from '#source/application/stored-records';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { ValidationError } from '#source/application/validation-error';
import { GroupRole, GroupSettingsProblem } from '#source/domain/group';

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
  const [groups, opportunity] = await Promise.all([
    ports.groups.forPerson(personId),
    ports.opportunities.find(opportunityId),
  ]);
  if (opportunity == null || !groups.some((group) => group.id === opportunity.groupId)) {
    throw new AbsentResourceError(`opportunity ${opportunityId}`);
  }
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
