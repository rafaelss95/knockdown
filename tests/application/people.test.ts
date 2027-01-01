import { expect, test } from 'vitest';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { emptyAssumptions } from '#source/application/assumptions';
import { inviteMember } from '#source/application/invitations';
import { namesAmong } from '#source/application/names';
import {
  accountDeletion,
  changeMemberRole,
  createGroup,
  deleteAccount,
  groupsOf,
  openSearch,
  removeMember,
  renameGroup,
  renamePerson,
  saveAssumptions,
  saveSearch,
  signIn,
} from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind, SettingsPart } from '#source/domain/activity';
import { TextKind, textLimits } from '#source/domain/field-limits';
import { AccountProblem, GroupRole, GroupSettingsProblem } from '#source/domain/group';
import { SAMPLE_CITY, SAMPLE_FIRST_NAME, SAMPLE_GROUP_NAME } from '#tests/support/fake';
import { ownerGroup, partnerGroup, trioGroup } from '#tests/support/lot-setup';
import { testPorts } from '#tests/support/ports';

const TOO_LONG_NAME_LENGTH = textLimits[TextKind.NAME].maximumLength + 1;
const TOO_LONG_GROUP_NAME_LENGTH = 61;
const FEED_LENGTH = 20;

test('creates a person on the first sign-in and finds the same person later', async () => {
  const ports = testPorts();
  const first = await signIn(ports, ' Teresa@Example.test ');
  const again = await signIn(ports, 'teresa@example.test');
  expect(first).toStrictEqual({ displayName: 'teresa', email: 'teresa@example.test', id: 'id-1' });
  expect(again).toStrictEqual(first);
  await expect(signIn(ports, 'not an e-mail')).rejects.toThrow(ValidationError);
});

test('renames a person and keeps the new name for the next sign-in', async () => {
  const ports = testPorts();
  const person = await signIn(ports, 'teresa@example.test');
  const renamed = await renamePerson(ports, person, `  ${SAMPLE_FIRST_NAME}   S. `);
  expect(renamed).toStrictEqual({ ...person, displayName: `${SAMPLE_FIRST_NAME} S.` });
  await expect(signIn(ports, 'teresa@example.test')).resolves.toStrictEqual(renamed);
  await expect(renamePerson(ports, person, '   ')).rejects.toThrow(ValidationError);
  await expect(renamePerson(ports, person, 'R'.repeat(TOO_LONG_NAME_LENGTH))).rejects.toThrow(
    ValidationError,
  );
});

test('creates a group with its creator and refuses a blank name', async () => {
  const ports = testPorts();
  const owner = await signIn(ports, 'owner@example.test');
  const group = await createGroup(ports, owner, ` ${SAMPLE_GROUP_NAME} `);
  expect(group.name).toBe(SAMPLE_GROUP_NAME);
  const members = await ports.groups.members(group.id);
  expect(members.map((person) => person.email)).toStrictEqual(['owner@example.test']);
  await expect(createGroup(ports, owner, ' ')).rejects.toThrow(ValidationError);
});

test('keeps groups private to their members', async () => {
  const { group, ports } = await ownerGroup();
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(saveSearch(ports, stranger, group.id, openSearch())).rejects.toThrow(
    AbsentResourceError,
  );
  await expect(inviteMember(ports, stranger, group.id, 'x@example.test')).rejects.toThrow(
    AbsentResourceError,
  );
});

test('saves the group search', async () => {
  const { group, owner, ports } = await ownerGroup();
  const search = { ...openSearch(), cities: [SAMPLE_CITY], states: ['TO'] };
  await saveSearch(ports, owner, group.id, search);
  await expect(ports.groups.find(group.id)).resolves.toMatchObject({ savedSearch: search });
  await expect(ports.groups.find('missing')).resolves.toBeNull();
});

test('signs in the same new person once when two requests arrive together', async () => {
  const ports = testPorts();
  const [one, other] = await Promise.all([
    signIn(ports, 'together@example.test'),
    signIn(ports, 'together@example.test'),
  ]);
  expect(one.id).toBe(other.id);
});

test('lets only the admin rename the group, with a name of 1 to 60 characters', async () => {
  const { group, owner, partner, ports } = await partnerGroup();
  const roles = await ports.groups.members(group.id);
  expect(roles.map((member) => member.role)).toStrictEqual([GroupRole.ADMIN, GroupRole.PARTNER]);
  await expect(renameGroup(ports, partner, group.id, 'Grupo Teste')).rejects.toStrictEqual(
    new ValidationError([GroupSettingsProblem.ADMIN_ONLY]),
  );
  const nameError = new ValidationError([GroupSettingsProblem.NAME]);
  await expect(renameGroup(ports, owner, group.id, '  ')).rejects.toStrictEqual(nameError);
  await expect(
    renameGroup(ports, owner, group.id, 'G'.repeat(TOO_LONG_GROUP_NAME_LENGTH)),
  ).rejects.toStrictEqual(nameError);
  await renameGroup(ports, owner, group.id, ' Grupo Teste ');
  await expect(ports.groups.find(group.id)).resolves.toMatchObject({ name: 'Grupo Teste' });
  const feedEntries = await ports.activities.feed(
    group.id,
    [ActivityKind.SETTINGS_CHANGED],
    FEED_LENGTH,
  );
  expect(feedEntries.map((activity) => activity.detail.part)).toContain(SettingsPart.NAME);
  await renameGroup(ports, owner, group.id, 'Grupo Teste');
  await expect(
    ports.activities.feed(group.id, [ActivityKind.SETTINGS_CHANGED], FEED_LENGTH),
  ).resolves.toHaveLength(feedEntries.length);
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(renameGroup(ports, stranger, group.id, 'Outro')).rejects.toThrow(
    AbsentResourceError,
  );
  await expect(
    createGroup(ports, owner, 'G'.repeat(TOO_LONG_GROUP_NAME_LENGTH)),
  ).rejects.toStrictEqual(nameError);
});

test('lets an admin change roles and remove members but never leave the group without an admin', async () => {
  const { group, owner, partner, ports, third } = await trioGroup();
  const adminOnly = new ValidationError([GroupSettingsProblem.ADMIN_ONLY]);
  await expect(removeMember(ports, partner, group.id, third.id)).rejects.toStrictEqual(adminOnly);
  await expect(saveAssumptions(ports, partner, group.id, emptyAssumptions())).rejects.toStrictEqual(
    adminOnly,
  );
  await expect(
    changeMemberRole(ports, partner, group.id, { personId: partner.id, role: GroupRole.ADMIN }),
  ).rejects.toStrictEqual(adminOnly);
  const lastAdmin = new ValidationError([GroupSettingsProblem.LAST_ADMIN]);
  await expect(
    changeMemberRole(ports, owner, group.id, { personId: owner.id, role: GroupRole.PARTNER }),
  ).rejects.toStrictEqual(lastAdmin);
  await expect(removeMember(ports, owner, group.id, owner.id)).rejects.toStrictEqual(lastAdmin);
  await changeMemberRole(ports, owner, group.id, { personId: partner.id, role: GroupRole.ADMIN });
  await changeMemberRole(ports, owner, group.id, { personId: partner.id, role: GroupRole.ADMIN });
  await changeMemberRole(ports, owner, group.id, { personId: owner.id, role: GroupRole.PARTNER });
  await expect(removeMember(ports, owner, group.id, third.id)).rejects.toStrictEqual(adminOnly);
  await removeMember(ports, partner, group.id, third.id);
  const members = await ports.groups.members(group.id);
  expect(members.map((member) => [member.email, member.role])).toStrictEqual([
    ['owner@example.test', GroupRole.PARTNER],
    ['partner@example.test', GroupRole.ADMIN],
  ]);
  await expect(groupsOf(ports, third)).resolves.toStrictEqual([]);
  await expect(removeMember(ports, partner, group.id, third.id)).rejects.toThrow(
    AbsentResourceError,
  );
  const feedEntries = await ports.activities.feed(
    group.id,
    [ActivityKind.SETTINGS_CHANGED],
    FEED_LENGTH,
  );
  expect(feedEntries.map((activity) => activity.detail.part)).toStrictEqual(
    expect.arrayContaining([SettingsPart.REMOVAL, SettingsPart.ROLE]),
  );
});

const KEPT_NAME = 'Partner (deleted)';
const SOLO_GROUP_NAME = 'Solo group';

test('refuses to delete the account of the last admin of a group with other members', async () => {
  const { group, owner, ports } = await partnerGroup();
  await expect(accountDeletion(ports, owner)).resolves.toStrictEqual({
    blockingGroupNames: [group.name],
    soloGroupNames: [],
  });
  await expect(deleteAccount(ports, owner, KEPT_NAME)).rejects.toStrictEqual(
    new ValidationError([AccountProblem.LAST_ADMIN]),
  );
  await expect(ports.people.findByEmail(owner.email)).resolves.toStrictEqual(owner);
  await expect(groupsOf(ports, owner)).resolves.toHaveLength(1);
});

test('keeps the name in the history, drops the e-mail, and deletes the groups with nobody else', async () => {
  const { group, owner, partner, ports } = await partnerGroup();
  const soloGroup = await createGroup(ports, partner, SOLO_GROUP_NAME);
  await expect(accountDeletion(ports, partner)).resolves.toStrictEqual({
    blockingGroupNames: [],
    soloGroupNames: [SOLO_GROUP_NAME],
  });
  await expect(deleteAccount(ports, partner, KEPT_NAME)).resolves.toStrictEqual({
    blockingGroupNames: [],
    soloGroupNames: [SOLO_GROUP_NAME],
  });
  await expect(ports.groups.find(soloGroup.id)).resolves.toBeNull();
  await expect(ports.groups.all()).resolves.toStrictEqual([group]);
  await expect(ports.people.findByEmail(partner.email)).resolves.toBeNull();
  await expect(ports.people.find(partner.id)).resolves.toMatchObject({ displayName: KEPT_NAME });
  const members = await ports.groups.members(group.id);
  expect(members.map((member) => member.id)).toStrictEqual([owner.id]);
  await expect(namesAmong(ports, await ports.groups.everyone(group.id), [])).resolves.toStrictEqual(
    new Map([
      [owner.id, owner.displayName],
      [partner.id, KEPT_NAME],
    ]),
  );
  const [entry] = await ports.activities.feed(group.id, [ActivityKind.SETTINGS_CHANGED], 1);
  expect(entry?.detail).toStrictEqual({ part: SettingsPart.ACCOUNT_DELETION, person: KEPT_NAME });
});

test('lets the last admin delete the account once another member is admin', async () => {
  const { group, owner, partner, ports } = await partnerGroup();
  await changeMemberRole(ports, owner, group.id, { personId: partner.id, role: GroupRole.ADMIN });
  await deleteAccount(ports, owner, KEPT_NAME);
  const members = await ports.groups.members(group.id);
  expect(members).toStrictEqual([
    expect.objectContaining({ id: partner.id, role: GroupRole.ADMIN }),
  ]);
});
