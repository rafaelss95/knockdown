import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { notifications } from '#source/application/notifications';
import { openSearch, saveSearch } from '#source/application/people';
import {
  activityLabel,
  copy,
  groupNamedText,
  notificationsLabel,
  notificationTitle,
} from '#source/client/copy';
import { LIVE_NOTIFICATIONS_PATH } from '#source/contract/endpoints';
import { ActivityKind } from '#source/contract/shared';
import { liveSockets } from '#tests/client/live-socket';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { groupWithPeople } from '#tests/support/ports';

const REFRESH_INTERVAL_IN_MILLISECONDS = 60_000;

afterEach(() => {
  vi.useRealTimers();
});

test('counts what the others did, lists it in a sheet, and marks it read on opening', async () => {
  const worker = serveLocalWorker();
  const { group, people } = await groupWithPeople(worker.ports, [
    'owner@example.test',
    'partner@example.test',
  ]);
  const [owner, partner] = people;
  if (owner == null || partner == null) {
    return;
  }
  await saveSearch(worker.ports, partner, group.id, openSearch());
  openApplication(`/groups/${group.id}`);
  const bell = await screen.findByRole('button', { name: notificationsLabel(1) });
  expect(bell).toHaveTextContent('1');
  fireEvent.click(bell);
  const sheet = await screen.findByRole('dialog', { name: copy.notifications });
  expect(
    within(sheet).getByText(
      notificationTitle(partner.displayName, activityLabel(ActivityKind.SETTINGS_CHANGED)),
    ),
  ).toBeVisible();
  expect(within(sheet).getByText(new RegExp(groupNamedText(group.name), 'u'))).toBeVisible();
  expect(new URLSearchParams(window.location.search).get('dialog')).toBe('notifications');
  await waitFor(async () => {
    await expect(notifications(worker.ports, owner)).resolves.toMatchObject({ unreadCount: 0 });
  });
  fireEvent.keyDown(sheet, { key: 'Escape' });
  await expect(
    screen.findByRole('button', { name: notificationsLabel(0) }),
  ).resolves.not.toHaveTextContent('1');
});

test('looks again as soon as the live socket says something changed', async () => {
  const worker = serveLocalWorker();
  const { group, people } = await groupWithPeople(worker.ports, [
    'owner@example.test',
    'partner@example.test',
  ]);
  const [, partner] = people;
  if (partner == null) {
    return;
  }
  openApplication(`/groups/${group.id}`);
  await screen.findByRole('button', { name: notificationsLabel(0) });
  const [socket] = liveSockets();
  expect(socket?.address).toBe(`ws://${window.location.host}${LIVE_NOTIFICATIONS_PATH}`);
  await saveSearch(worker.ports, partner, group.id, openSearch());
  socket?.receive('changed');
  await expect(screen.findByRole('button', { name: notificationsLabel(1) })).resolves.toBeVisible();
});

test('says when nothing is new and looks again every minute', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const worker = serveLocalWorker();
  const { group, people } = await groupWithPeople(worker.ports, [
    'owner@example.test',
    'partner@example.test',
  ]);
  const [, partner] = people;
  if (partner == null) {
    return;
  }
  openApplication(`/groups/${group.id}`);
  fireEvent.click(await screen.findByRole('button', { name: notificationsLabel(0) }));
  const sheet = await screen.findByRole('dialog', { name: copy.notifications });
  expect(within(sheet).getByText(copy.emptyNotifications)).toBeVisible();
  fireEvent.keyDown(sheet, { key: 'Escape' });
  await saveSearch(worker.ports, partner, group.id, openSearch());
  await vi.advanceTimersByTimeAsync(REFRESH_INTERVAL_IN_MILLISECONDS);
  await expect(screen.findByRole('button', { name: notificationsLabel(1) })).resolves.toBeVisible();
});
