import { expect, test } from 'vitest';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { emptyAssumptions } from '#source/application/assumptions';
import {
  addGroupMember,
  changeMemberRole,
  createGroup,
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
import { GroupRole, GroupSettingsProblem } from '#source/domain/group';
import { sampleCity, sampleFirstName, sampleGroupName } from '#tests/support/fake';
import { groupWithPeople, testPorts } from '#tests/support/ports';

const TOO_LONG_NAME_LENGTH = 41;
const TOO_LONG_GROUP_NAME_LENGTH = 61;
const FEED_LENGTH = 20;
const MEMBER_COUNT = 3;

test('creates a person on the first sign-in and finds the same person later', async () => {
  const ports = testPorts();
  const first = await signIn(ports, ' Teresa@Example.test ');
  const again = await signIn(ports, 'teresa@example.test');
  expect(first).toEqual({ displayName: 'teresa', email: 'teresa@example.test', id: 'id-1' });
  expect(again).toEqual(first);
  await expect(signIn(ports, 'not an e-mail')).rejects.toThrow(ValidationError);
});

test('renames a person and keeps the new name for the next sign-in', async () => {
  const ports = testPorts();
  const person = await signIn(ports, 'teresa@example.test');
  const renamed = await renamePerson(ports, person, `  ${sampleFirstName}   S. `);
  expect(renamed).toEqual({ ...person, displayName: `${sampleFirstName} S.` });
  await expect(signIn(ports, 'teresa@example.test')).resolves.toEqual(renamed);
  await expect(renamePerson(ports, person, '   ')).rejects.toThrow(ValidationError);
  await expect(renamePerson(ports, person, 'R'.repeat(TOO_LONG_NAME_LENGTH))).rejects.toThrow(
    ValidationError,
  );
});

test('creates a group with its creator and adds members by e-mail once', async () => {
  const ports = testPorts();
  const owner = await signIn(ports, 'owner@example.test');
  const group = await createGroup(ports, owner, ` ${sampleGroupName} `);
  await addGroupMember(ports, owner, group.id, 'partner@example.test');
  await addGroupMember(ports, owner, group.id, 'partner@example.test');
  expect(group.name).toBe(sampleGroupName);
  const members = await ports.groups.members(group.id);
  expect(members.map((person) => person.email)).toEqual([
    'owner@example.test',
    'partner@example.test',
  ]);
  await expect(createGroup(ports, owner, ' ')).rejects.toThrow(ValidationError);
});

test('keeps groups private to their members', async () => {
  const ports = testPorts();
  const { group } = await groupWithPeople(ports, ['owner@example.test']);
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(saveSearch(ports, stranger, group.id, openSearch())).rejects.toThrow(
    AbsentResourceError,
  );
  await expect(addGroupMember(ports, stranger, group.id, 'x@example.test')).rejects.toThrow(
    AbsentResourceError,
  );
});

test('saves the group search', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ['owner@example.test']);
  const [owner] = people;
  const search = { ...openSearch(), cities: [sampleCity], states: ['TO'] };
  if (owner != null) {
    await saveSearch(ports, owner, group.id, search);
  }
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
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [
    'owner@example.test',
    'partner@example.test',
  ]);
  const [owner, partner] = people;
  if (owner == null || partner == null) {
    throw new RangeError('the group needs two people');
  }
  const roles = await ports.groups.members(group.id);
  expect(roles.map((member) => member.role)).toEqual([GroupRole.ADMIN, GroupRole.PARTNER]);
  await expect(renameGroup(ports, partner, group.id, 'Grupo Teste')).rejects.toEqual(
    new ValidationError([GroupSettingsProblem.ADMIN_ONLY]),
  );
  const nameError = new ValidationError([GroupSettingsProblem.NAME]);
  await expect(renameGroup(ports, owner, group.id, '  ')).rejects.toEqual(nameError);
  await expect(
    renameGroup(ports, owner, group.id, 'G'.repeat(TOO_LONG_GROUP_NAME_LENGTH)),
  ).rejects.toEqual(nameError);
  await renameGroup(ports, owner, group.id, ' Grupo Teste ');
  await expect(ports.groups.find(group.id)).resolves.toMatchObject({ name: 'Grupo Teste' });
  const feed = await ports.activities.feed(group.id, [ActivityKind.SETTINGS_CHANGED], FEED_LENGTH);
  expect(feed.map((activity) => activity.detail.part)).toContain(SettingsPart.NAME);
  await renameGroup(ports, owner, group.id, 'Grupo Teste');
  await expect(
    ports.activities.feed(group.id, [ActivityKind.SETTINGS_CHANGED], FEED_LENGTH),
  ).resolves.toHaveLength(feed.length);
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(renameGroup(ports, stranger, group.id, 'Outro')).rejects.toThrow(
    AbsentResourceError,
  );
  await expect(createGroup(ports, owner, 'G'.repeat(TOO_LONG_GROUP_NAME_LENGTH))).rejects.toEqual(
    nameError,
  );
});

test('lets an admin change roles and remove members but never leave the group without an admin', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [
    'owner@example.test',
    'partner@example.test',
    'third@example.test',
  ]);
  const [owner, partner, third] = people;
  if (owner == null || partner == null || third == null) {
    throw new RangeError('the group needs three people');
  }
  const adminOnly = new ValidationError([GroupSettingsProblem.ADMIN_ONLY]);
  await expect(addGroupMember(ports, partner, group.id, 'new@example.test')).rejects.toEqual(
    adminOnly,
  );
  await expect(removeMember(ports, partner, group.id, third.id)).rejects.toEqual(adminOnly);
  await expect(saveAssumptions(ports, partner, group.id, emptyAssumptions())).rejects.toEqual(
    adminOnly,
  );
  await expect(
    changeMemberRole(ports, partner, group.id, { personId: partner.id, role: GroupRole.ADMIN }),
  ).rejects.toEqual(adminOnly);
  const lastAdmin = new ValidationError([GroupSettingsProblem.LAST_ADMIN]);
  await expect(
    changeMemberRole(ports, owner, group.id, { personId: owner.id, role: GroupRole.PARTNER }),
  ).rejects.toEqual(lastAdmin);
  await expect(removeMember(ports, owner, group.id, owner.id)).rejects.toEqual(lastAdmin);
  await changeMemberRole(ports, owner, group.id, { personId: partner.id, role: GroupRole.ADMIN });
  await changeMemberRole(ports, owner, group.id, { personId: partner.id, role: GroupRole.ADMIN });
  await changeMemberRole(ports, owner, group.id, { personId: owner.id, role: GroupRole.PARTNER });
  await expect(removeMember(ports, owner, group.id, third.id)).rejects.toEqual(adminOnly);
  await removeMember(ports, partner, group.id, third.id);
  const members = await ports.groups.members(group.id);
  expect(members.map((member) => [member.email, member.role])).toEqual([
    ['owner@example.test', GroupRole.PARTNER],
    ['partner@example.test', GroupRole.ADMIN],
  ]);
  await expect(groupsOf(ports, third)).resolves.toEqual([]);
  await expect(removeMember(ports, partner, group.id, third.id)).rejects.toThrow(
    AbsentResourceError,
  );
  await addGroupMember(ports, partner, group.id, 'third@example.test');
  await expect(ports.groups.members(group.id)).resolves.toHaveLength(MEMBER_COUNT);
  const feed = await ports.activities.feed(group.id, [ActivityKind.SETTINGS_CHANGED], FEED_LENGTH);
  expect(feed.map((activity) => activity.detail.part)).toEqual(
    expect.arrayContaining([SettingsPart.REMOVAL, SettingsPart.ROLE]),
  );
});
