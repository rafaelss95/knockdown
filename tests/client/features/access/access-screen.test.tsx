import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ApiCallError } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { signOutPath } from '#source/client/paths';
import { blockEmailText } from '#source/client/texts/group-texts';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { AccessProblem } from '#source/domain/access';
import { markupProblems } from '#tests/client/clean-markup';
import { dialogClosed, openAlertDialog, openDialog, typeInto } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { reportedErrors } from '#tests/client/reported-errors';
import { restrictedPorts, testPorts } from '#tests/support/ports';
import { required } from '#tests/support/required';

const ADMINISTRATOR_EMAIL = 'owner@example.test';
const FRIEND_EMAIL = 'friend@example.test';

async function sendEmail(email: string): Promise<HTMLElement> {
  const dialog = await openDialog(document.body, screenCopy.accessEmail.allow);
  typeInto(within(dialog).getByLabelText(copy.account.email), email);
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  return dialog;
}

test('opens the access list from the account menu, adds an e-mail, and removes it', async () => {
  const { ports } = serveLocalWorker(restrictedPorts([ADMINISTRATOR_EMAIL]));
  openApplication('/groups');
  fireEvent.click(await within(appBar()).findByRole('button', { name: 'OW owner' }));
  fireEvent.click(await screen.findByRole('link', { name: copy.access.title }));
  await expect(
    screen.findByRole('heading', { level: 1, name: copy.access.title }),
  ).resolves.toBeVisible();
  await expect(screen.findByText(screenCopy.accessEmail.administrator)).resolves.toBeVisible();
  expect(screen.queryByRole('button', { name: copy.action.remove })).toBeNull();
  await sendEmail(FRIEND_EMAIL);
  await dialogClosed();
  await expect(screen.findByText(FRIEND_EMAIL)).resolves.toBeVisible();
  await expect(ports.accessEmails.isListed(FRIEND_EMAIL)).resolves.toBe(true);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  const confirm = await openAlertDialog(
    document.body,
    copy.action.remove,
    screenCopy.accessEmail.block,
  );
  expect(within(confirm).getByText(blockEmailText(FRIEND_EMAIL))).toBeVisible();
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await waitFor(() => {
    expect(screen.queryByText(FRIEND_EMAIL)).toBeNull();
  });
  await expect(ports.accessEmails.isListed(FRIEND_EMAIL)).resolves.toBe(false);
});

test('says in the form that the e-mail already has access', async () => {
  serveLocalWorker(restrictedPorts([ADMINISTRATOR_EMAIL]));
  openApplication('/access');
  await screen.findByText(screenCopy.accessEmail.administrator);
  const dialog = await sendEmail(ADMINISTRATOR_EMAIL);
  await expect(
    within(dialog).findByText(required(problemTexts[AccessProblem.ALREADY_ALLOWED])),
  ).resolves.toBeVisible();
});

test('hides the access list from a person who does not manage it', async () => {
  serveLocalWorker(testPorts());
  openApplication('/access');
  await expect(
    screen.findByRole('heading', { name: copy.app.missingPageTitle }),
  ).resolves.toBeVisible();
  fireEvent.click(await within(appBar()).findByRole('button', { name: 'OW owner' }));
  await expect(screen.findByRole('link', { name: copy.terms.title })).resolves.toBeVisible();
  expect(screen.queryByRole('link', { name: copy.access.title })).toBeNull();
});

test.each(['/', '/groups'])(
  'tells a person outside the list at %s to ask for access or to change accounts',
  async (path) => {
    serveLocalWorker(restrictedPorts([ADMINISTRATOR_EMAIL]), FRIEND_EMAIL);
    const reported = reportedErrors();
    openApplication(path);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(copy.access.refusedTitle);
    expect(within(alert).getByRole('link', { name: copy.account.signOut })).toHaveAttribute(
      'href',
      signOutPath(),
    );
    expect(reported.every((error) => error instanceof ApiCallError)).toBe(true);
  },
);
