import { expect, test } from 'vitest';
import { AbsentResourceError } from '#source/application/absent-resource-error.ts';
import {
  addGroupMember,
  createGroup,
  openSearch,
  renameGroup,
  renamePerson,
  saveSearch,
  SettingsPart,
  signIn,
} from '#source/application/people.ts';
import { ActivityKind } from '#source/application/ports.ts';
import { ValidationError } from '#source/application/validation-error.ts';
import { GroupSettingsProblem } from '#source/domain/group.ts';
import { groupWithPeople, testPorts } from '#tests/support/ports.ts';

const TOO_LONG_NAME_LENGTH = 41;
const TOO_LONG_GROUP_NAME_LENGTH = 61;
const FEED_LENGTH = 20;

test('creates a person on the first sign-in and finds the same person later', async () => {
  const ports = testPorts();
  const first = await signIn(ports, ' Rafael@Example.test ');
  const again = await signIn(ports, 'rafael@example.test');
  expect(first).toEqual({ displayName: 'rafael', email: 'rafael@example.test', id: 'id-1' });
  expect(again).toEqual(first);
  await expect(signIn(ports, 'not an e-mail')).rejects.toThrow(ValidationError);
});

test('renames a person and keeps the new name for the next sign-in', async () => {
  const ports = testPorts();
  const person = await signIn(ports, 'rafael@example.test');
  const renamed = await renamePerson(ports, person, '  Rafael   S. ');
  expect(renamed).toEqual({ ...person, displayName: 'Rafael S.' });
  await expect(signIn(ports, 'rafael@example.test')).resolves.toEqual(renamed);
  await expect(renamePerson(ports, person, '   ')).rejects.toThrow(ValidationError);
  await expect(renamePerson(ports, person, 'R'.repeat(TOO_LONG_NAME_LENGTH))).rejects.toThrow(
    ValidationError,
  );
});

test('creates a group with its creator and adds members by e-mail once', async () => {
  const ports = testPorts();
  const owner = await signIn(ports, 'owner@example.test');
  const group = await createGroup(ports, owner, ' Partners ');
  await addGroupMember(ports, owner, group.id, 'partner@example.test');
  await addGroupMember(ports, owner, group.id, 'partner@example.test');
  expect(group.name).toBe('Partners');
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
  const search = { ...openSearch(), cities: ['Aracaju'], states: ['SE'] };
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
  expect(group.adminId).toBe(owner.id);
  await expect(renameGroup(ports, partner, group.id, 'Grupo Sergipe')).rejects.toEqual(
    new ValidationError([GroupSettingsProblem.ADMIN_ONLY]),
  );
  const nameError = new ValidationError([GroupSettingsProblem.NAME]);
  await expect(renameGroup(ports, owner, group.id, '  ')).rejects.toEqual(nameError);
  await expect(
    renameGroup(ports, owner, group.id, 'G'.repeat(TOO_LONG_GROUP_NAME_LENGTH)),
  ).rejects.toEqual(nameError);
  await renameGroup(ports, owner, group.id, ' Grupo Sergipe ');
  await expect(ports.groups.find(group.id)).resolves.toMatchObject({
    adminId: owner.id,
    name: 'Grupo Sergipe',
  });
  const feed = await ports.activities.feed(group.id, [ActivityKind.SETTINGS_CHANGED], FEED_LENGTH);
  expect(feed.map((activity) => activity.detail['part'])).toContain(SettingsPart.NAME);
  await renameGroup(ports, owner, group.id, 'Grupo Sergipe');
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
