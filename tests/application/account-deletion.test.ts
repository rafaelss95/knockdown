import { expect, test } from 'vitest';
import type { Person, Ports, PurchaseGroup } from '#source/application/ports';
import { namesFor } from '#source/application/names';
import {
  accountDeletion,
  changeMemberRole,
  createGroup,
  deleteAccount,
  groupsOf,
} from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind, SettingsPart } from '#source/domain/activity';
import { AccountProblem, GroupRole } from '#source/domain/group';
import { groupWithPeople, testPorts } from '#tests/support/ports';

const OWNER_EMAIL = 'owner@example.test';
const PARTNER_EMAIL = 'partner@example.test';
const KEPT_NAME = 'Partner (deleted)';
const SOLO_GROUP_NAME = 'Solo group';

test('refuses to delete the account of the last admin of a group with other members', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [OWNER_EMAIL, PARTNER_EMAIL]);
  const [owner] = people;
  if (owner == null) {
    throw new RangeError('the test needs the owner');
  }
  await expect(accountDeletion(ports, owner)).resolves.toEqual({
    blockingGroupNames: [group.name],
    soloGroupNames: [],
  });
  await expect(deleteAccount(ports, owner, KEPT_NAME)).rejects.toEqual(
    new ValidationError([AccountProblem.LAST_ADMIN]),
  );
  await expect(ports.people.findByEmail(OWNER_EMAIL)).resolves.toEqual(owner);
  await expect(groupsOf(ports, owner)).resolves.toHaveLength(1);
});

test('keeps the name in the history, drops the e-mail, and deletes the groups with nobody else', async () => {
  const ports = testPorts();
  const { group, owner, partner } = await ownerAndPartner(ports);
  const soloGroup = await createGroup(ports, partner, SOLO_GROUP_NAME);
  await expect(accountDeletion(ports, partner)).resolves.toEqual({
    blockingGroupNames: [],
    soloGroupNames: [SOLO_GROUP_NAME],
  });
  await expect(deleteAccount(ports, partner, KEPT_NAME)).resolves.toEqual({
    blockingGroupNames: [],
    soloGroupNames: [SOLO_GROUP_NAME],
  });
  await expect(ports.groups.find(soloGroup.id)).resolves.toBeNull();
  await expect(ports.groups.all()).resolves.toEqual([group]);
  await expect(ports.people.findByEmail(PARTNER_EMAIL)).resolves.toBeNull();
  await expect(ports.people.find(partner.id)).resolves.toMatchObject({ displayName: KEPT_NAME });
  const members = await ports.groups.members(group.id);
  expect(members.map((member) => member.id)).toEqual([owner.id]);
  await expect(namesFor(ports, group.id, [])).resolves.toEqual(
    new Map([
      [owner.id, owner.displayName],
      [partner.id, KEPT_NAME],
    ]),
  );
  const [entry] = await ports.activities.feed(group.id, [ActivityKind.SETTINGS_CHANGED], 1);
  expect(entry?.detail).toEqual({ part: SettingsPart.ACCOUNT_DELETION, person: KEPT_NAME });
});

test('lets the last admin delete the account once another member is admin', async () => {
  const ports = testPorts();
  const { group, owner, partner } = await ownerAndPartner(ports);
  await changeMemberRole(ports, owner, group.id, { personId: partner.id, role: GroupRole.ADMIN });
  await deleteAccount(ports, owner, KEPT_NAME);
  const members = await ports.groups.members(group.id);
  expect(members).toEqual([expect.objectContaining({ id: partner.id, role: GroupRole.ADMIN })]);
});

async function ownerAndPartner(ports: Ports): Promise<OwnerAndPartner> {
  const { group, people } = await groupWithPeople(ports, [OWNER_EMAIL, PARTNER_EMAIL]);
  const [owner, partner] = people;
  if (owner == null || partner == null) {
    throw new RangeError('the test needs two people');
  }
  return { group, owner, partner };
}

type OwnerAndPartner = { group: PurchaseGroup; owner: Person; partner: Person };
