import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import { notifications } from '#source/application/notifications';
import { openSearch, saveSearch } from '#source/application/people';
import { copy, notificationsLabel } from '#source/client/copy';
import { activityLabel } from '#source/client/texts/group-labels';
import { groupNamedText } from '#source/client/texts/group-texts';
import { notificationTitle } from '#source/client/texts/sentences';
import { LIVE_NOTIFICATIONS_PATH } from '#source/contract/endpoints';
import { ActivityKind } from '#source/contract/shared';
import { containing, loadedDialog } from '#tests/client/controls';
import { liveSockets } from '#tests/client/live-socket';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { ReachedObserver } from '#tests/client/reached-observer';
import { partnerGroup } from '#tests/support/lot-setup';
import { required } from '#tests/support/required';

const CHANGE_COUNT = 2;
const FIRST_PAGE_COUNT = 30;
const MANY_CHANGE_COUNT = 33;
const REFRESH_INTERVAL_IN_MILLISECONDS = 60_000;
const REFRESH_SPACING_IN_MILLISECONDS = 3000;

afterEach(() => {
  vi.useRealTimers();
});

async function unreadBecomes(ports: Ports, person: Person, unreadCount: number): Promise<void> {
  await waitFor(async () => {
    await expect(notifications(ports, person)).resolves.toMatchObject({ unreadCount });
  });
}

test('counts what the others did, lists it in a sheet, and reads it one at a time', async () => {
  const worker = serveLocalWorker();
  const { group, owner, partner } = await partnerGroup(worker.ports);
  await saveSearch(worker.ports, partner, group.id, openSearch());
  await saveSearch(worker.ports, partner, group.id, openSearch());
  openApplication(`/groups/${group.id}`);
  const bell = await screen.findByRole('button', { name: notificationsLabel(CHANGE_COUNT) });
  expect(bell).toHaveTextContent(String(CHANGE_COUNT));
  fireEvent.click(bell);
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.notification.title }),
  );
  const title = notificationTitle(
    partner.displayName,
    activityLabel(ActivityKind.SETTINGS_CHANGED),
  );
  expect(within(sheet).getAllByText(title)).toHaveLength(CHANGE_COUNT);
  const groupText = groupNamedText(group.name);
  expect(within(sheet).getAllByText(containing(groupText))).toHaveLength(CHANGE_COUNT);
  expect(new URLSearchParams(location.search).get('dialog')).toBe('notifications');
  await expect(notifications(worker.ports, owner)).resolves.toMatchObject({
    unreadCount: CHANGE_COUNT,
  });
  const [first] = within(sheet).getAllByRole('button', {
    name: `${copy.notification.markRead}: ${title}`,
  });
  fireEvent.click(required(first));
  await unreadBecomes(worker.ports, owner, 1);
  const [unread] = await within(sheet).findAllByRole('button', {
    name: `${copy.notification.markUnread}: ${title}`,
  });
  fireEvent.click(required(unread));
  await unreadBecomes(worker.ports, owner, CHANGE_COUNT);
  fireEvent.click(
    await within(sheet).findByRole('button', { name: copy.notification.markAllRead }),
  );
  await unreadBecomes(worker.ports, owner, 0);
  expect(within(sheet).queryByRole('button', { name: copy.notification.markAllRead })).toBeNull();
  fireEvent.keyDown(sheet, { key: 'Escape' });
  await expect(
    screen.findByRole('button', { name: notificationsLabel(0) }),
  ).resolves.not.toHaveTextContent('1');
});

test('loads the older notifications at the end of the sheet and reads one of them', async () => {
  const worker = serveLocalWorker();
  const { group, owner, partner } = await partnerGroup(worker.ports);
  for (let count = 0; count < MANY_CHANGE_COUNT; count += 1) {
    await saveSearch(worker.ports, partner, group.id, openSearch());
  }
  vi.stubGlobal('IntersectionObserver', ReachedObserver);
  openApplication(`/groups/${group.id}`);
  fireEvent.click(
    await screen.findByRole('button', { name: notificationsLabel(MANY_CHANGE_COUNT) }),
  );
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.notification.title }),
  );
  const title = notificationTitle(
    partner.displayName,
    activityLabel(ActivityKind.SETTINGS_CHANGED),
  );
  const markReadName = `${copy.notification.markRead}: ${title}`;
  await waitFor(() => {
    expect(within(sheet).getAllByRole('button', { name: markReadName })).toHaveLength(
      MANY_CHANGE_COUNT,
    );
  });
  expect(within(sheet).queryByText(copy.notification.loadingMore)).toBeNull();
  expect(worker.requests.some((request) => request.startsWith('GET /api/notifications?'))).toBe(
    true,
  );
  const oldest = within(sheet).getAllByRole('button', { name: markReadName }).at(-1);
  fireEvent.click(required(oldest));
  await waitFor(() => {
    expect(within(sheet).getAllByRole('button', { name: markReadName })).toHaveLength(
      MANY_CHANGE_COUNT - 1,
    );
  });
  const page = await notifications(worker.ports, owner);
  expect(page).toMatchObject({ hasMore: true, unreadCount: FIRST_PAGE_COUNT });
});

test('looks again as soon as the live socket says something changed', async () => {
  const worker = serveLocalWorker();
  const { group, partner } = await partnerGroup(worker.ports);
  openApplication(`/groups/${group.id}`);
  await screen.findByRole('button', { name: notificationsLabel(0) });
  const [socket] = liveSockets();
  expect(socket?.address).toBe(`ws://${location.host}${LIVE_NOTIFICATIONS_PATH}`);
  await saveSearch(worker.ports, partner, group.id, openSearch());
  socket?.receive('changed');
  await expect(screen.findByRole('button', { name: notificationsLabel(1) })).resolves.toBeVisible();
});

test('answers a burst of live messages with one request now and one after a pause', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const worker = serveLocalWorker();
  const { group } = await partnerGroup(worker.ports);
  openApplication(`/groups/${group.id}`);
  await screen.findByRole('button', { name: notificationsLabel(0) });
  const lookCount = (): number =>
    worker.requests.filter((request) => request === 'GET /api/notifications').length;
  const firstCount = lookCount();
  const [socket] = liveSockets();
  for (const message of ['first', 'second', 'third']) {
    socket?.receive(message);
  }
  expect(lookCount()).toBe(firstCount + 1);
  await vi.advanceTimersByTimeAsync(REFRESH_SPACING_IN_MILLISECONDS);
  expect(lookCount()).toBe(firstCount + CHANGE_COUNT);
  await vi.advanceTimersByTimeAsync(REFRESH_SPACING_IN_MILLISECONDS);
  expect(lookCount()).toBe(firstCount + CHANGE_COUNT);
});

test('says when nothing is new and looks again every minute', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const worker = serveLocalWorker();
  const { group, partner } = await partnerGroup(worker.ports);
  openApplication(`/groups/${group.id}`);
  fireEvent.click(await screen.findByRole('button', { name: notificationsLabel(0) }));
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.notification.title }),
  );
  expect(within(sheet).getByText(copy.notification.empty)).toBeVisible();
  fireEvent.keyDown(sheet, { key: 'Escape' });
  await saveSearch(worker.ports, partner, group.id, openSearch());
  await vi.advanceTimersByTimeAsync(REFRESH_INTERVAL_IN_MILLISECONDS);
  await expect(screen.findByRole('button', { name: notificationsLabel(1) })).resolves.toBeVisible();
});

test('opens the notifications from a shared address and closes them back to the page', async () => {
  const worker = serveLocalWorker();
  const { group } = await partnerGroup(worker.ports);
  openApplication(`/groups/${group.id}?dialog=notifications`);
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.notification.title }),
  );
  fireEvent.keyDown(sheet, { key: 'Escape' });
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: copy.notification.title })).toBeNull();
  });
  expect(new URLSearchParams(location.search).get('dialog')).toBeNull();
});
