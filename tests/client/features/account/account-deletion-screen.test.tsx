import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { copy } from '#source/client/copy';
import { leaveFor } from '#source/client/navigation';
import { signOutPath } from '#source/client/paths';
import { blockingGroupsText, deletedPersonText } from '#source/client/texts/group-texts';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { AccountProblem } from '#source/domain/group';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { groupWithPeople, testPorts } from '#tests/support/ports';
import { required } from '#tests/support/required';

vi.mock(import('#source/client/navigation'), () => ({ leaveFor: vi.fn<(path: string) => void>() }));

const OWNER_EMAIL = 'owner@example.test';
const PARTNER_EMAIL = 'partner@example.test';

test('deletes the account of a partner, keeps the marked name, and signs out', async () => {
  const ports = testPorts();
  const { people } = await groupWithPeople(ports, [OWNER_EMAIL, PARTNER_EMAIL]);
  const [, secondPerson] = people;
  const partner = required(secondPerson);
  serveLocalWorker(ports, PARTNER_EMAIL);
  openApplication('/account/delete');
  await expect(screen.findByText(screenCopy.accountDeletion.effect)).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: copy.account.deleteAccount }));
  const confirm = await screen.findByRole('alertdialog', { name: copy.account.deleteAccount });
  expect(within(confirm).getByText(screenCopy.accountDeletion.confirm)).toBeVisible();
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await waitFor(() => {
    expect(leaveFor).toHaveBeenCalledWith(signOutPath());
  });
  await expect(ports.people.find(partner.id)).resolves.toMatchObject({
    displayName: deletedPersonText(partner.displayName),
  });
  await expect(ports.people.findByEmail(PARTNER_EMAIL)).resolves.toBeNull();
});

test('tells the last admin which groups need another admin first', async () => {
  const ports = testPorts();
  const { group } = await groupWithPeople(ports, [OWNER_EMAIL, PARTNER_EMAIL]);
  serveLocalWorker(ports, OWNER_EMAIL);
  openApplication('/account/delete');
  await expect(screen.findByText(blockingGroupsText([group.name]))).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: copy.account.deleteAccount }));
  const confirm = await screen.findByRole('alertdialog', { name: copy.account.deleteAccount });
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await expect(
    screen.findByText(required(problemTexts[AccountProblem.LAST_ADMIN])),
  ).resolves.toBeVisible();
  await expect(ports.people.findByEmail(OWNER_EMAIL)).resolves.not.toBeNull();
});
