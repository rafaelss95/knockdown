import { expect, test } from 'vitest';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import {
  markNotification,
  notifications,
  readNotifications,
} from '#source/application/notifications';
import { openSearch, saveSearch } from '#source/application/people';
import { ActivityKind } from '#source/application/ports';
import { groupWithPeople, testPorts } from '#tests/support/ports';

test('lists what the others did in the groups of the person and counts it until read', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [
    'owner@example.test',
    'partner@example.test',
  ]);
  const [owner, partner] = people;
  if (owner == null || partner == null) {
    return;
  }
  await saveSearch(ports, owner, group.id, openSearch());
  await saveSearch(ports, partner, group.id, openSearch());
  const first = await notifications(ports, owner);
  expect(first.unreadCount).toBe(1);
  expect(first.entries).toMatchObject([
    {
      activity: { createdBy: partner.id, kind: ActivityKind.SETTINGS_CHANGED },
      actorName: partner.displayName,
      canUndo: false,
      groupName: group.name,
      isUnread: true,
      lotAddress: null,
    },
  ]);
  const read = await readNotifications(ports, owner);
  expect(read.unreadCount).toBe(0);
  expect(read.entries).toMatchObject([{ isUnread: false }]);
  await saveSearch(ports, partner, group.id, openSearch());
  const later = await notifications(ports, owner);
  expect(later.unreadCount).toBe(1);
  expect(later.entries.map((entry) => entry.isUnread)).toEqual([true, false]);
  await expect(notifications(ports, partner)).resolves.toMatchObject({
    entries: [{ actorName: owner.displayName, isUnread: true }],
    unreadCount: 1,
  });
});

test('reads and unreads one notification at a time and clears every choice when all are read', async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, [
    'owner@example.test',
    'partner@example.test',
  ]);
  const [owner, partner] = people;
  if (owner == null || partner == null) {
    return;
  }
  await saveSearch(ports, partner, group.id, openSearch());
  await saveSearch(ports, partner, group.id, openSearch());
  const listed = await notifications(ports, owner);
  const [newest, older] = listed.entries;
  if (newest == null || older == null) {
    return;
  }
  const oneRead = await markNotification(ports, owner, newest.activityNumber, true);
  expect(oneRead.unreadCount).toBe(1);
  expect(oneRead.entries.map((entry) => entry.isUnread)).toEqual([false, true]);
  const allRead = await readNotifications(ports, owner);
  expect(allRead.unreadCount).toBe(0);
  const oneUnread = await markNotification(ports, owner, older.activityNumber, false);
  expect(oneUnread.entries.map((entry) => entry.isUnread)).toEqual([false, true]);
  await expect(readNotifications(ports, owner)).resolves.toMatchObject({ unreadCount: 0 });
  await expect(markNotification(ports, partner, newest.activityNumber, true)).rejects.toThrow(
    AbsentResourceError,
  );
});
