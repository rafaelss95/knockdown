import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { createGroup, signIn } from '#source/application/people';
import { initialsOf } from '#source/client/account';
import { copy } from '#source/client/copy';
import { loadFonts } from '#source/client/fonts';
import { finishOnboarding, hasFinishedOnboarding } from '#source/client/onboarding';
import { onboardingStepLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { joinedGroupText } from '#source/client/texts/sentences';
import { markupProblems } from '#tests/client/clean-markup';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';

const GROUP_NAME = 'Exemplo';
const LONG_NAME = 'Ana de Souza Lima';
const OWNER_EMAIL = 'owner@example.test';
const STEP_COUNT = 4;
const FONT_FILE_COUNT = 2;

async function groupOfOwner(): Promise<string> {
  const { ports } = serveLocalWorker();
  const owner = await signIn(ports, OWNER_EMAIL);
  const group = await createGroup(ports, owner, GROUP_NAME);
  return group.id;
}

test('opens the onboarding from the start page on the first visit', async () => {
  await groupOfOwner();
  openApplication('/');
  await expect(
    screen.findByRole('heading', { name: joinedGroupText(GROUP_NAME) }),
  ).resolves.toBeVisible();
  expect(window.location.pathname).toBe('/onboarding');
  expect(
    screen.getByText(onboardingStepLabel(1, STEP_COUNT, screenCopy.onboarding.identity)),
  ).toBeVisible();
  expect(screen.getByText(screenCopy.onboarding.invitation)).toHaveAttribute(
    'data-example',
    'true',
  );
  expect(screen.getByRole('link', { name: copy.account.signOut })).toHaveAttribute(
    'href',
    '/cdn-cgi/access/logout',
  );
  expect(document.querySelector('.app-bar')).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('walks the four steps and ends on the assumptions of the group', async () => {
  const groupId = await groupOfOwner();
  openApplication('/onboarding');
  await screen.findByRole('heading', { name: joinedGroupText(GROUP_NAME) });
  fireEvent.click(screen.getByRole('button', { name: copy.action.continueStep }));
  await expect(
    screen.findByRole('heading', { level: 1, name: screenCopy.onboarding.nextGroups }),
  ).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: copy.action.continueStep }));
  await screen.findByRole('heading', { level: 1, name: screenCopy.onboarding.nextClasses });
  fireEvent.click(screen.getByRole('button', { name: copy.action.continueStep }));
  await screen.findByRole('heading', { level: 1, name: screenCopy.onboarding.nextFirstStep });
  expect(
    screen.getByText(onboardingStepLabel(STEP_COUNT, STEP_COUNT, screenCopy.onboarding.stepFirst)),
  ).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: screenCopy.assumption.open }));
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/groups/${groupId}/settings`);
  });
  expect(hasFinishedOnboarding()).toBe(true);
});

test('skips to the lots of the group and does not open the onboarding again', async () => {
  const groupId = await groupOfOwner();
  openApplication('/onboarding');
  fireEvent.click(await screen.findByRole('button', { name: screenCopy.onboarding.skip }));
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/groups/${groupId}`);
  });
  expect(hasFinishedOnboarding()).toBe(true);
});

test('offers to create a group when the person is in none', async () => {
  serveLocalWorker();
  openApplication('/onboarding');
  await expect(
    screen.findByRole('heading', { name: copy.group.firstGroupTitle }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('link', { name: copy.group.createShort })).toHaveAttribute(
    'href',
    '/groups',
  );
  expect(screen.getByRole('button', { name: screenCopy.invitation.joinShort })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('keeps the onboarding finished only while the browser allows storage', () => {
  expect(hasFinishedOnboarding()).toBe(false);
  expect(finishOnboarding()).toBe(true);
  expect(hasFinishedOnboarding()).toBe(true);
  const refuse = (): never => {
    throw new DOMException('refused', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
  expect(hasFinishedOnboarding()).toBe(true);
  expect(finishOnboarding()).toBe(false);
});

test('writes the initials of the person for the avatar', () => {
  expect(initialsOf('Marina Rocha')).toBe('MR');
  expect(initialsOf('  Teresa  ')).toBe('TE');
  expect(initialsOf(LONG_NAME)).toBe('AL');
});

test('loads the two files of the font when the browser can', () => {
  expect(loadFonts()).toBe(0);
  const added: unknown[] = [];
  vi.stubGlobal(
    'FontFace',
    class {
      readonly family: string;
      constructor(family: string) {
        this.family = family;
      }
    },
  );
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { add: (face: unknown) => added.push(face) },
  });
  expect(loadFonts()).toBe(FONT_FILE_COUNT);
  expect(added).toHaveLength(FONT_FILE_COUNT);
});
