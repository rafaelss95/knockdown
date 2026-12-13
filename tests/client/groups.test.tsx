import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { createGroup, groupsOf, signIn } from '#source/application/people';
import { copy, pageTitle, problemTexts } from '#source/client/copy';
import { homePath } from '#source/client/paths';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  groupsSubtitleText,
  joinedToastText,
  pendingInvitationsText,
  receivedInvitationText,
} from '#source/client/texts/sentences';
import { createdGroupSchema } from '#source/contract/api';
import { invitationsAddress } from '#source/contract/app-addresses';
import { markupProblems } from '#tests/client/clean-markup';
import { dialogClosed, keepEditing, openDialog, withAnyShortDate } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client';
import {
  coastCity,
  exampleGroupName,
  partnersGroupName,
  sampleCity,
  sampleGroupName,
} from '#tests/support/fake';

const CITY_GROUP_NAME = `${partnersGroupName} de ${sampleCity}`;
const INVITEE_EMAIL = 'invitee@example.test';
const INVITATION_COUNT = 2;
const OWNER_EMAIL = 'owner@example.test';
const FIRST_REQUEST_COUNT = 2;
const OWNER_NAME = 'owner';

async function openedGroupCreation(): Promise<HTMLElement> {
  openApplication('/groups');
  await screen.findByText(copy.group.empty);
  return openDialog(document.body, copy.group.create);
}
test('lists no group at first and explains how to start', async () => {
  serveLocalWorker();
  openApplication('/groups');
  await expect(screen.findByText(copy.group.empty)).resolves.toBeVisible();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(copy.group.title);
  const dialog = await openDialog(document.body, copy.group.create);
  expect(within(dialog).getByLabelText(copy.group.name)).toBeRequired();
  expect(within(dialog).getByLabelText(copy.group.name)).toHaveAttribute(
    'placeholder',
    copy.group.namePlaceholder,
  );
  expect(within(dialog).getByText(copy.group.createHelp)).toBeVisible();
  expect(document.title).toBe(pageTitle(copy.group.title));
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('lists the groups of the person with a link to each one', async () => {
  const { ports } = serveLocalWorker();
  const owner = await signIn(ports, OWNER_EMAIL);
  const group = await createGroup(ports, owner, CITY_GROUP_NAME);
  openApplication('/groups');
  const link = await within(screen.getByRole('main')).findByRole('link', {
    name: (name: string) => name.startsWith(CITY_GROUP_NAME),
  });
  expect(link).toHaveAttribute('href', `/groups/${group.id}`);
  expect(screen.getByText(groupsSubtitleText(1))).toBeVisible();
  expect(screen.queryByText(copy.group.empty)).toBeNull();
});

test('creates a group and opens its page', async () => {
  const worker = serveLocalWorker();
  const dialog = await openedGroupCreation();
  fireEvent.input(within(dialog).getByLabelText(copy.group.name), {
    target: { value: `  ${exampleGroupName}  ` },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', { level: 1, name: exampleGroupName }),
  ).resolves.toBeVisible();
  await expect(screen.findByText(copy.group.created)).resolves.toBeVisible();
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  const [group] = await groupsOf(worker.ports, owner);
  expect(window.location.pathname).toBe(`/groups/${group?.id ?? ''}/settings`);
  const pageRequests = worker.requests.filter((request) => request !== 'GET /api/notifications');
  expect(pageRequests.slice(0, FIRST_REQUEST_COUNT)).toEqual([
    'GET /api/groups',
    'POST /api/groups',
  ]);
  expect(pageRequests.slice(FIRST_REQUEST_COUNT).toSorted()).toEqual(
    ['GET /api/groups', `GET /api/groups/${group?.id ?? ''}/settings`].toSorted(),
  );
});

test('shows the problem when the name is blank and keeps the form', async () => {
  serveLocalWorker();
  const dialog = await openedGroupCreation();
  const field = within(dialog).getByLabelText(copy.group.name);
  fireEvent.input(field, { target: { value: '   ' } });
  fireEvent.submit(field.closest('form') ?? field);
  await expect(within(dialog).findByRole('alert')).resolves.toHaveTextContent(
    problemTexts['group-name'] ?? '',
  );
  expect(within(dialog).getByRole('button', { name: copy.action.save })).toBeEnabled();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('opens the groups from the start page when the person has none', async () => {
  serveLocalWorker();
  openApplication('/');
  await expect(screen.findByText(copy.group.empty)).resolves.toBeVisible();
  expect(window.location.pathname).toBe('/groups');
});

test('asks before discarding a typed form and shows the save in progress', async () => {
  const worker = serveLocalWorker();
  const dialog = await openedGroupCreation();
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
  const again = await openDialog(document.body, copy.group.create);
  fireEvent.input(within(again).getByLabelText(copy.group.name), {
    target: { value: screenCopy.member.partners },
  });
  fireEvent.click(within(again).getByRole('button', { name: copy.action.cancel }));
  const ask = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  await keepEditing(ask);
  expect(within(again).getByLabelText(copy.group.name)).toHaveValue(screenCopy.member.partners);
  fireEvent.keyDown(within(again).getByLabelText(copy.group.name), { key: 'Escape' });
  const escaped = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  fireEvent.click(within(escaped).getByRole('button', { name: copy.action.cancel }));
  let release = (): void => undefined;
  const workerFetch = globalThis.fetch;
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) => {
    if (options?.method === 'POST') {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    }
    return workerFetch(input, options);
  });
  const save = within(again).getByRole('button', { name: copy.action.save });
  fireEvent.click(save);
  await waitFor(() => {
    expect(save).toBeDisabled();
  });
  expect(save).toHaveAttribute('aria-busy', 'true');
  expect(save.querySelector('.button-spinner')).not.toBeNull();
  release();
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await waitFor(async () => {
    await expect(groupsOf(worker.ports, owner)).resolves.toHaveLength(1);
  });
});

test('discards a typed form after confirming', async () => {
  serveLocalWorker();
  const dialog = await openedGroupCreation();
  fireEvent.input(within(dialog).getByLabelText(copy.group.name), {
    target: { value: screenCopy.member.partners },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  const ask = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  fireEvent.click(within(ask).getByRole('button', { name: copy.action.confirm }));
  await dialogClosed();
  const fresh = await openDialog(document.body, copy.group.create);
  expect(within(fresh).getByLabelText(copy.group.name)).toHaveValue('');
  fireEvent.click(within(fresh).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
});

test('joins a group with an invitation and declines another', async () => {
  const worker = serveLocalWorker(undefined, INVITEE_EMAIL);
  const owner = apiClient(worker.ports);
  const firstGroupPath = await newGroupPath(owner);
  await owner.post(`${firstGroupPath}/invitations`, { email: INVITEE_EMAIL });
  const created = await jsonOf(createdGroupSchema, owner.post('/api/groups', { name: coastCity }));
  await owner.post(`/api/groups/${created.group.id}/invitations`, { email: INVITEE_EMAIL });
  openApplication('/groups');
  const join = await openDialog(document.body, screenCopy.invitation.join);
  await expect(
    within(join).findByText(pendingInvitationsText(INVITATION_COUNT)),
  ).resolves.toBeVisible();
  expect(
    within(join).getAllByText(
      withAnyShortDate((date) => receivedInvitationText(OWNER_NAME, 1, date)),
    ),
  ).toHaveLength(INVITATION_COUNT);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  const lagarto = within(join).getByText(coastCity).closest('li') ?? join;
  fireEvent.click(within(lagarto).getByRole('button', { name: screenCopy.invitation.decline }));
  await expect(screen.findByText(screenCopy.invitation.declined)).resolves.toBeVisible();
  await waitFor(() => {
    expect(within(join).queryByText(coastCity)).toBeNull();
  });
  fireEvent.click(within(join).getByRole('button', { name: screenCopy.invitation.accept }));
  await expect(screen.findByText(joinedToastText(sampleGroupName))).resolves.toBeVisible();
  await expect(
    screen.findByRole('heading', { level: 1, name: sampleGroupName }),
  ).resolves.toBeVisible();
  expect(window.location.pathname).toBe(`${firstGroupPath.replace('/api', '')}/settings`);
});

test('opens the pending invitations as soon as the invited person enters', async () => {
  const worker = serveLocalWorker(undefined, INVITEE_EMAIL);
  const owner = apiClient(worker.ports);
  await owner.post(`${await newGroupPath(owner)}/invitations`, { email: INVITEE_EMAIL });
  openApplication(homePath());
  await expect(
    screen.findByRole('dialog', { name: screenCopy.invitation.join }),
  ).resolves.toBeVisible();
  expect(`${window.location.pathname}${window.location.search}`).toBe(invitationsAddress());
});

test('says when the account has no invitation', async () => {
  serveLocalWorker();
  openApplication('/groups');
  const join = await openDialog(document.body, screenCopy.invitation.join);
  await expect(within(join).findByText(screenCopy.invitation.empty)).resolves.toBeVisible();
});
