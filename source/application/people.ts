import type { InferOutput } from 'valibot';
import { array, intersect, object, pipe, readonly } from 'valibot';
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
import { auditStamp, groupActivity } from '#source/application/audit';
import {
  groupRuleSchema,
  personSchema,
  purchaseGroupSchema,
  roleHolderSchema,
} from '#source/application/ports';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind, SettingsPart } from '#source/domain/activity';
import { decisionSubjects, defaultRule } from '#source/domain/decision';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { AccountProblem, GroupRole, GroupSettingsProblem, isGroupName } from '#source/domain/group';
import { isShareInBasisPoints } from '#source/domain/money';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
const MAXIMUM_DISPLAY_NAME_LENGTH = textLimits[TextKind.NAME].maximumLength;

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
  await ports.people.save(person, { at: ports.clock(), by: person.id });
  return (await ports.people.findByEmail(normalized)) ?? person;
}

export async function renamePerson(ports: Ports, actor: Person, name: string): Promise<Person> {
  const displayName = name.trim().replaceAll(/\s+/gu, ' ');
  if (displayName.length === 0 || displayName.length > MAXIMUM_DISPLAY_NAME_LENGTH) {
    throw new ValidationError(['display-name']);
  }
  const renamed = { ...actor, displayName };
  await ports.people.save(renamed, auditStamp(ports, actor));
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
  const stamp = auditStamp(ports, actor);
  await ports.groups.create(group, stamp);
  await ports.groups.addMember(group.id, actor.id, GroupRole.ADMIN, stamp);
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
  const stamp = auditStamp(ports, actor);
  await ports.groups.rename(group.id, trimmed, stamp);
  await ports.activities.add(
    groupActivity(actor, group.id, ActivityKind.SETTINGS_CHANGED, stamp.at, {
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
  const stamp = auditStamp(ports, actor);
  await ports.groups.addMember(groupId, person.id, GroupRole.PARTNER, stamp);
  await ports.activities.add(
    groupActivity(actor, groupId, ActivityKind.SETTINGS_CHANGED, stamp.at, {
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
  const stamp = auditStamp(ports, actor);
  await ports.groups.setRole(group.id, member.id, change.role, stamp);
  await ports.activities.add(
    groupActivity(actor, group.id, ActivityKind.SETTINGS_CHANGED, stamp.at, {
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
  const stamp = auditStamp(ports, actor);
  await ports.groups.removeMember(group.id, member.id, stamp);
  await ports.activities.add(
    groupActivity(actor, group.id, ActivityKind.SETTINGS_CHANGED, stamp.at, {
      part: SettingsPart.REMOVAL,
      person: member.displayName,
    }),
  );
}

export async function accountDeletion(ports: Ports, actor: Person): Promise<AccountDeletion> {
  const plan = await deletionPlan(ports, actor);
  return {
    blockingGroupNames: plan.blockingGroups.map((group) => group.name),
    soloGroupNames: plan.soloGroups.map((group) => group.name),
  };
}

export async function deleteAccount(
  ports: Ports,
  actor: Person,
  keptName: string,
): Promise<AccountDeletion> {
  const plan = await deletionPlan(ports, actor);
  if (plan.blockingGroups.length > 0) {
    throw new ValidationError([AccountProblem.LAST_ADMIN]);
  }
  const stamp = auditStamp(ports, actor);
  await ports.people.forget(
    {
      activities: plan.sharedGroups.map((group) =>
        groupActivity(actor, group.id, ActivityKind.SETTINGS_CHANGED, stamp.at, {
          part: SettingsPart.ACCOUNT_DELETION,
          person: keptName,
        }),
      ),
      keptName,
      personId: actor.id,
      removedGroupIds: plan.soloGroups.map((group) => group.id),
    },
    stamp,
  );
  return { blockingGroupNames: [], soloGroupNames: plan.soloGroups.map((group) => group.name) };
}

async function deletionPlan(ports: Ports, actor: Person): Promise<DeletionPlan> {
  const plan: DeletionPlan = { blockingGroups: [], sharedGroups: [], soloGroups: [] };
  const membersByGroup = await ports.groups.fellowMembers(actor.id);
  for (const group of await ports.groups.forPerson(actor.id)) {
    const members = membersByGroup.get(group.id) ?? [];
    const member = members.find((each) => each.id === actor.id) ?? null;
    if (member == null) {
      continue;
    }
    if (members.length === 1) {
      plan.soloGroups.push(group);
      continue;
    }
    if (isLastAdmin(members, member)) {
      plan.blockingGroups.push(group);
      continue;
    }
    plan.sharedGroups.push(group);
  }
  return plan;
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
  const [members, rules] = await Promise.all([
    ports.groups.members(groupId),
    Promise.all(
      decisionSubjects().map(async (subject) => ({
        rule: await ruleFor(ports, groupId, subject),
        subject,
      })),
    ),
  ]);
  return { group, members, rules };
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
  const stamp = auditStamp(ports, actor);
  await ports.groups.saveAssumptions(groupId, checkedAssumptions(assumptions), stamp);
  await ports.activities.add(
    groupActivity(actor, groupId, ActivityKind.SETTINGS_CHANGED, stamp.at, {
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
  await requireAdmin(ports, actor.id, groupId);
  const stamp = auditStamp(ports, actor);
  await ports.groups.saveRule(groupId, rule, stamp);
  await ports.activities.add(
    groupActivity(actor, groupId, ActivityKind.SETTINGS_CHANGED, stamp.at, {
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
  const stamp = auditStamp(ports, actor);
  await ports.groups.saveSearch(groupId, search, stamp);
  await ports.activities.add(
    groupActivity(actor, groupId, ActivityKind.SETTINGS_CHANGED, stamp.at, {
      part: SettingsPart.SEARCH,
    }),
  );
}

export const groupDetailsSchema = object({
  group: purchaseGroupSchema,
  members: pipe(array(intersect([personSchema, roleHolderSchema])), readonly()),
  rules: pipe(array(groupRuleSchema), readonly()),
});

export type AccountDeletion = {
  blockingGroupNames: readonly string[];
  soloGroupNames: readonly string[];
};

type DeletionPlan = {
  blockingGroups: PurchaseGroup[];
  sharedGroups: PurchaseGroup[];
  soloGroups: PurchaseGroup[];
};

export type RoleChange = { personId: string; role: GroupRole };

export type GroupDetails = InferOutput<typeof groupDetailsSchema>;
