import type {
  GroupMember,
  GroupAssumptions,
  GroupRule,
  Person,
  Ports,
  PurchaseGroup,
} from '#source/application/ports';
import type { DecisionRule, DecisionSubject } from '#source/domain/decision';
import type { SavedSearch } from '#source/domain/lot';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { requireAdmin, requireGroup } from '#source/application/access';
import { checkedAssumptions, emptyAssumptions } from '#source/application/assumptions';
import { groupActivity } from '#source/application/audit';
import { ActivityKind } from '#source/application/ports';
import { ValidationError } from '#source/application/validation-error';
import { decisionSubjects, defaultRule } from '#source/domain/decision';
import { GroupRole, GroupSettingsProblem, isGroupName } from '#source/domain/group';
import { isShareInBasisPoints } from '#source/domain/money';

export enum SettingsPart {
  ASSUMPTIONS = 'assumptions',
  INVITATION = 'invitation',
  MEMBER = 'member',
  NAME = 'name',
  REMOVAL = 'removal',
  ROLE = 'role',
  RULE = 'rule',
  SEARCH = 'search',
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
const MAXIMUM_DISPLAY_NAME_LENGTH = 40;

export function checkedEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (!emailPattern.test(normalized)) {
    throw new ValidationError(['email']);
  }
  return normalized;
}

export async function signIn(ports: Ports, email: string): Promise<Person> {
  const normalized = checkedEmail(email);
  const existing = await ports.people.findByEmail(normalized);
  if (existing != null) {
    return existing;
  }
  const [localPart] = normalized.split('@');
  const person = {
    displayName: localPart ?? normalized,
    email: normalized,
    id: ports.identifiers(),
  };
  await ports.people.save(person, ports.clock());
  return (await ports.people.findByEmail(normalized)) ?? person;
}

export async function renamePerson(ports: Ports, actor: Person, name: string): Promise<Person> {
  const displayName = name.trim().replaceAll(/\s+/gu, ' ');
  if (displayName.length === 0 || displayName.length > MAXIMUM_DISPLAY_NAME_LENGTH) {
    throw new ValidationError(['display-name']);
  }
  const renamed = { ...actor, displayName };
  await ports.people.save(renamed, ports.clock());
  return renamed;
}

export function openSearch(): SavedSearch {
  return {
    cities: [],
    kinds: [],
    maximumPriceInCents: null,
    minimumDiscountInBasisPoints: null,
    saleTypes: [],
    states: [],
  };
}

export async function createGroup(
  ports: Ports,
  actor: Person,
  name: string,
): Promise<PurchaseGroup> {
  const trimmed = name.trim();
  if (!isGroupName(trimmed)) {
    throw new ValidationError([GroupSettingsProblem.NAME]);
  }
  const group = {
    assumptions: emptyAssumptions(),
    id: ports.identifiers(),
    name: trimmed,
    savedSearch: openSearch(),
  };
  const now = ports.clock();
  await ports.groups.create(group, actor.id, now);
  await ports.groups.addMember(group.id, actor.id, now, GroupRole.ADMIN);
  return group;
}

export async function renameGroup(
  ports: Ports,
  actor: Person,
  groupId: string,
  name: string,
): Promise<void> {
  const group = await requireAdmin(ports, actor.id, groupId);
  const trimmed = name.trim();
  if (!isGroupName(trimmed)) {
    throw new ValidationError([GroupSettingsProblem.NAME]);
  }
  if (trimmed === group.name) {
    return;
  }
  await ports.groups.rename(group.id, trimmed);
  await ports.activities.add(
    groupActivity(actor, group.id, ActivityKind.SETTINGS_CHANGED, ports.clock(), {
      part: SettingsPart.NAME,
    }),
  );
}

export async function addGroupMember(
  ports: Ports,
  actor: Person,
  groupId: string,
  email: string,
): Promise<Person> {
  await requireAdmin(ports, actor.id, groupId);
  const person = await signIn(ports, email);
  const members = await ports.groups.members(groupId);
  if (members.some((member) => member.id === person.id)) {
    return person;
  }
  const now = ports.clock();
  await ports.groups.addMember(groupId, person.id, now, GroupRole.PARTNER);
  await ports.activities.add(
    groupActivity(actor, groupId, ActivityKind.SETTINGS_CHANGED, now, {
      part: SettingsPart.MEMBER,
      person: person.displayName,
    }),
  );
  return person;
}

export async function changeMemberRole(
  ports: Ports,
  actor: Person,
  groupId: string,
  change: RoleChange,
): Promise<void> {
  const group = await requireAdmin(ports, actor.id, groupId);
  const members = await ports.groups.members(group.id);
  const member = members.find((each) => each.id === change.personId) ?? null;
  if (member == null) {
    throw new AbsentResourceError(`member ${change.personId}`);
  }
  if (member.role === change.role) {
    return;
  }
  if (isLastAdmin(members, member)) {
    throw new ValidationError([GroupSettingsProblem.LAST_ADMIN]);
  }
  await ports.groups.setRole(group.id, member.id, change.role);
  await ports.activities.add(
    groupActivity(actor, group.id, ActivityKind.SETTINGS_CHANGED, ports.clock(), {
      part: SettingsPart.ROLE,
      person: member.displayName,
      role: change.role,
    }),
  );
}

export async function removeMember(
  ports: Ports,
  actor: Person,
  groupId: string,
  personId: string,
): Promise<void> {
  const group = await requireAdmin(ports, actor.id, groupId);
  const members = await ports.groups.members(group.id);
  const member = members.find((each) => each.id === personId) ?? null;
  if (member == null) {
    throw new AbsentResourceError(`member ${personId}`);
  }
  if (isLastAdmin(members, member)) {
    throw new ValidationError([GroupSettingsProblem.LAST_ADMIN]);
  }
  await ports.groups.removeMember(group.id, member.id);
  await ports.activities.add(
    groupActivity(actor, group.id, ActivityKind.SETTINGS_CHANGED, ports.clock(), {
      part: SettingsPart.REMOVAL,
      person: member.displayName,
    }),
  );
}

function isLastAdmin(members: readonly GroupMember[], member: GroupMember): boolean {
  const adminCount = members.filter((each) => each.role === GroupRole.ADMIN).length;
  return member.role === GroupRole.ADMIN && adminCount === 1;
}

export async function showGroup(
  ports: Ports,
  actor: Person,
  groupId: string,
): Promise<GroupDetails> {
  const group = await requireGroup(ports, actor.id, groupId);
  const rules: GroupRule[] = [];
  for (const subject of decisionSubjects()) {
    rules.push({ rule: await ruleFor(ports, groupId, subject), subject });
  }
  return { group, members: await ports.groups.members(groupId), rules };
}

export async function groupsOf(ports: Ports, actor: Person): Promise<readonly PurchaseGroup[]> {
  return ports.groups.forPerson(actor.id);
}

export async function ruleFor(
  ports: Ports,
  groupId: string,
  subject: DecisionSubject,
): Promise<DecisionRule> {
  const rules = await ports.groups.rules(groupId);
  return rules.find((item) => item.subject === subject)?.rule ?? defaultRule(subject);
}

export async function saveAssumptions(
  ports: Ports,
  actor: Person,
  groupId: string,
  assumptions: GroupAssumptions,
): Promise<void> {
  await requireAdmin(ports, actor.id, groupId);
  await ports.groups.saveAssumptions(groupId, checkedAssumptions(assumptions));
  await ports.activities.add(
    groupActivity(actor, groupId, ActivityKind.SETTINGS_CHANGED, ports.clock(), {
      part: SettingsPart.ASSUMPTIONS,
    }),
  );
}

export async function saveDecisionRule(
  ports: Ports,
  actor: Person,
  groupId: string,
  rule: GroupRule,
): Promise<void> {
  await requireGroup(ports, actor.id, groupId);
  await ports.groups.saveRule(groupId, rule);
  await ports.activities.add(
    groupActivity(actor, groupId, ActivityKind.SETTINGS_CHANGED, ports.clock(), {
      part: SettingsPart.RULE,
      rule: rule.rule,
      subject: rule.subject,
    }),
  );
}

export async function saveSearch(
  ports: Ports,
  actor: Person,
  groupId: string,
  search: SavedSearch,
): Promise<void> {
  await requireGroup(ports, actor.id, groupId);
  const discount = search.minimumDiscountInBasisPoints;
  if (discount != null && !isShareInBasisPoints(discount)) {
    throw new ValidationError(['percentage']);
  }
  const price = search.maximumPriceInCents;
  if (price != null && !(Number.isSafeInteger(price) && price >= 0)) {
    throw new ValidationError(['amount']);
  }
  await ports.groups.saveSearch(groupId, search);
  await ports.activities.add(
    groupActivity(actor, groupId, ActivityKind.SETTINGS_CHANGED, ports.clock(), {
      part: SettingsPart.SEARCH,
    }),
  );
}

export type GroupDetails = {
  group: PurchaseGroup;
  members: readonly GroupMember[];
  rules: readonly GroupRule[];
};

export type RoleChange = {
  personId: string;
  role: GroupRole;
};
