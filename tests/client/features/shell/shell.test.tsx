import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { Person, PurchaseGroup } from '#source/application/stored-records';
import type { LocalWorker } from '#tests/client/local-worker';
import { createGroup, signIn } from '#source/application/people';
import { initialsOf } from '#source/client/account';
import { copy, pageTitle } from '#source/client/copy';
import { termsSections } from '#source/client/texts/content';
import { problemTexts } from '#source/client/texts/problem-texts';
import { markupProblems } from '#tests/client/clean-markup';
import { loadedDialog, typeInto } from '#tests/client/controls';
import { appBar, openApplication as open, serveLocalWorker } from '#tests/client/local-worker';
import { smallScreen } from '#tests/client/small-screen';
import {
  fakePersonName,
  FAMILY_GROUP_NAME,
  PARTNERS_GROUP_NAME,
  SAMPLE_CITY,
} from '#tests/support/fake';
import { importLots } from '#tests/support/lot-setup';
import { sampleLot } from '#tests/support/ports';
import { required } from '#tests/support/required';

const CITY_GROUP_NAME = `${PARTNERS_GROUP_NAME} de ${SAMPLE_CITY}`;
const NEW_NAME = fakePersonName();
const [, dataSection] = termsSections;

async function openAccountMenu(): Promise<void> {
  open('/nowhere');
  await screen.findByRole('heading', { name: copy.app.missingPageTitle });
  const avatar = await within(appBar()).findByText('OW');
  fireEvent.click(avatar.closest('button') ?? avatar);
}

async function twoGroups(): Promise<TwoGroups> {
  const worker = serveLocalWorker();
  const owner = await signIn(worker.ports, 'owner@example.test');
  const first = await createGroup(worker.ports, owner, CITY_GROUP_NAME);
  const second = await createGroup(worker.ports, owner, FAMILY_GROUP_NAME);
  return { first, owner, second, worker };
}

test('shows the missing page inside the shell with the links to the groups', async () => {
  serveLocalWorker();
  open('/nowhere');
  await expect(
    screen.findByRole('heading', { name: copy.app.missingPageTitle }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('link', { name: copy.app.skipLink })).toHaveAttribute('href', '#content');
  expect(within(appBar()).getByRole('link', { name: copy.app.productName })).toHaveAttribute(
    'href',
    '/',
  );
  expect(within(appBar()).getByRole('navigation')).toHaveTextContent(copy.group.title);
  expect(screen.getByRole('link', { name: copy.lot.goTo })).toHaveAttribute('href', '/groups');
  expect(document.title).toBe(pageTitle(copy.app.missingPageTitle));
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('links every screen of the group the page belongs to', async () => {
  serveLocalWorker();
  open('/groups/group-one/nowhere');
  await screen.findByRole('heading', { name: copy.app.missingPageTitle });
  const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
  expect(links).toStrictEqual(
    expect.arrayContaining([
      '/groups/group-one',
      '/groups/group-one/funnel',
      '/groups/group-one/bids',
      '/groups/group-one/import',
    ]),
  );
});

test('toggles between the light and the dark theme and keeps the choice', async () => {
  serveLocalWorker();
  document.documentElement.dataset.theme = 'light';
  open('/nowhere');
  const button = await within(appBar()).findByRole('button', { name: copy.theme.title });
  fireEvent.click(button);
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  expect(localStorage.getItem('theme')).toBe('dark');
  fireEvent.click(button);
  expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  expect(localStorage.getItem('theme')).toBe('light');
});

test('lists the identity, the theme, the terms and the sign out in the account menu', async () => {
  serveLocalWorker();
  await openAccountMenu();
  const terms = await screen.findByRole('link', { name: copy.terms.title });
  expect(screen.getByText('owner@example.test')).toBeVisible();
  expect(screen.getByText(copy.account.accessIdentity)).toBeVisible();
  const dark = screen.getByRole('button', { name: copy.theme.dark });
  expect(dark).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(dark);
  expect(dark).toHaveAttribute('aria-pressed', 'true');
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  fireEvent.click(screen.getByRole('button', { name: copy.theme.device }));
  expect(localStorage.getItem('theme')).toBe('system');
  expect(terms).toHaveAttribute('href', '/terms');
  expect(screen.getByRole('link', { name: copy.account.signOut })).toHaveAttribute(
    'href',
    '/cdn-cgi/access/logout',
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('renames the account from the account menu', async () => {
  const worker = serveLocalWorker();
  open('/nowhere');
  await screen.findByRole('heading', { name: copy.app.missingPageTitle });
  const avatar = await within(appBar()).findByText('OW');
  const menuButton = required(avatar.closest('button'));
  expect(menuButton).toHaveAccessibleName('OW owner');
  fireEvent.click(menuButton);
  const edit = await screen.findByRole('button', { name: copy.action.edit });
  expect(edit.parentElement).toHaveTextContent(/^owner/u);
  expect(edit.parentElement).not.toHaveTextContent('owner@example.test');
  fireEvent.click(edit);
  const canceled = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.account.yourName }),
  );
  fireEvent.click(within(canceled).getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  });
  fireEvent.click(menuButton);
  fireEvent.click(await screen.findByRole('button', { name: copy.action.edit }));
  const naming = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.account.yourName }),
  );
  expect(within(naming).getByLabelText(copy.account.name)).toHaveValue('owner');
  typeInto(within(naming).getByLabelText(copy.account.name), '   ');
  fireEvent.click(within(naming).getByRole('button', { name: copy.action.save }));
  await expect(within(naming).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['display-name']),
  );
  typeInto(within(naming).getByLabelText(copy.account.name), NEW_NAME);
  fireEvent.click(within(naming).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(copy.account.nameSaved)).resolves.toBeVisible();
  await waitFor(() => {
    expect(within(appBar()).getByText(initialsOf(NEW_NAME))).toBeVisible();
  });
  expect(within(appBar()).getByText(initialsOf(NEW_NAME)).closest('button')).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  const saved = await worker.ports.people.findByEmail('owner@example.test');
  expect(saved?.displayName).toBe(NEW_NAME);
});

test('opens one dialog to rename the account on a screen with a page header', async () => {
  serveLocalWorker();
  open('/groups');
  await screen.findByRole('heading', { level: 1, name: copy.group.title });
  const avatar = await within(appBar()).findByText('OW');
  fireEvent.click(required(avatar.closest('button')));
  fireEvent.click(await screen.findByRole('button', { name: copy.action.edit }));
  await loadedDialog(await screen.findByRole('dialog', { name: copy.account.yourName }));
  expect(screen.getAllByRole('dialog', { name: copy.account.yourName })).toHaveLength(1);
});

test('shows the terms and privacy page', async () => {
  serveLocalWorker();
  open('/terms');
  await expect(
    screen.findByRole('heading', { level: 1, name: copy.terms.title }),
  ).resolves.toBeVisible();
  expect(
    screen.getByRole('heading', { level: 2, name: required(dataSection?.title) }),
  ).toBeVisible();
  expect(screen.getByText(copy.terms.contact)).toHaveAttribute('data-example', 'true');
  await waitFor(() => {
    expect(document.title).toBe(pageTitle(copy.terms.title));
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('restarts the onboarding from the account menu', async () => {
  serveLocalWorker();
  localStorage.setItem('onboarding', 'finished');
  await openAccountMenu();
  fireEvent.click(await screen.findByRole('link', { name: copy.account.restartOnboarding }));
  await waitFor(() => {
    expect(location.pathname).toBe('/onboarding');
  });
  expect(localStorage.getItem('onboarding')).toBeNull();
  await waitFor(() => {
    expect(screen.queryByRole('link', { name: copy.account.restartOnboarding })).toBeNull();
  });
});

test('marks the link of the screen the page shows', async () => {
  serveLocalWorker();
  open('/groups/group-one/funnel');
  const navigation = within(appBar()).getByRole('navigation');
  const funnel = within(navigation).getByRole('link', { name: copy.funnel.title });
  await waitFor(() => {
    expect(funnel).toHaveAttribute('aria-current', 'page');
  });
  expect(within(navigation).getByRole('link', { name: copy.lot.title })).not.toHaveAttribute(
    'aria-current',
  );
});

test('marks the lots link on the list, filtered or not, and on a lot', async () => {
  serveLocalWorker();
  open('/groups/group-one?verdict=worthwhile');
  const navigation = within(appBar()).getByRole('navigation');
  await waitFor(() => {
    expect(within(navigation).getByRole('link', { name: copy.lot.title })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
  expect(within(navigation).getByRole('link', { name: copy.funnel.title })).not.toHaveAttribute(
    'aria-current',
  );
});

test('repeats the main screens in the tab bar for a small screen', async () => {
  serveLocalWorker();
  open('/groups/group-one/bids');
  const tabBar = required(document.querySelector<HTMLElement>('.tab-bar'));
  const tabs = within(tabBar).getAllByRole('link');
  expect(tabs.map((tab) => tab.textContent)).toStrictEqual([
    copy.lot.title,
    copy.funnel.title,
    copy.bid.title,
    copy.group.title,
    copy.import.title,
  ]);
  await waitFor(() => {
    expect(within(tabBar).getByRole('link', { name: copy.bid.title })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
  expect(within(tabBar).getByRole('link', { name: copy.group.title })).toHaveAttribute(
    'href',
    '/groups',
  );
});

test('switches the group from the selector beside the brand and keeps the screen', async () => {
  const { first, second } = await twoGroups();
  open(`/groups/${first.id}/funnel`);
  fireEvent.click(await within(appBar()).findByRole('button', { name: CITY_GROUP_NAME }));
  const current = await screen.findByRole('menuitem', { name: CITY_GROUP_NAME });
  expect(current).toHaveAttribute('aria-current', 'true');
  expect(current).toHaveAttribute('href', `/groups/${first.id}/funnel`);
  expect(screen.getByRole('menuitem', { name: FAMILY_GROUP_NAME })).toHaveAttribute(
    'href',
    `/groups/${second.id}/funnel`,
  );
  expect(screen.getByRole('menuitem', { name: FAMILY_GROUP_NAME })).not.toHaveAttribute(
    'aria-current',
  );
  expect(screen.getByRole('menuitem', { name: copy.group.seeAll })).toHaveAttribute(
    'href',
    '/groups',
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.keyDown(current, { key: 'Escape' });
  await waitFor(() => {
    expect(screen.queryByRole('menuitem', { name: FAMILY_GROUP_NAME })).toBeNull();
  });
});

test('switches to the lots of another group from a lot page', async () => {
  const { first, owner, second, worker } = await twoGroups();
  await importLots(worker.ports, owner, first.id, { lots: [sampleLot()], origin: 'list.csv' });
  const [opportunity] = await worker.ports.opportunities.forGroup(first.id);
  open(`/opportunities/${required(opportunity?.id)}`);
  fireEvent.click(await within(appBar()).findByRole('button', { name: CITY_GROUP_NAME }));
  await expect(screen.findByRole('menuitem', { name: FAMILY_GROUP_NAME })).resolves.toHaveAttribute(
    'href',
    `/groups/${second.id}`,
  );
});

test('puts the vocabulary in the account menu on a small screen', async () => {
  smallScreen();
  serveLocalWorker();
  await openAccountMenu();
  const vocabulary = await screen.findByRole('link', { name: copy.vocabulary.title });
  expect(vocabulary).toHaveAttribute('href', '/vocabulary');
});

test('shows a strip while the device is offline', async () => {
  serveLocalWorker();
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  open('/nowhere');
  await expect(screen.findByText(copy.app.offlineText)).resolves.toBeVisible();
  online.mockReturnValue(true);
  fireEvent(required(document.defaultView), new Event('online'));
  await waitFor(() => {
    expect(screen.queryByText(copy.app.offlineText)).toBeNull();
  });
});

test('keeps the page when the logo points to the page already shown', async () => {
  serveLocalWorker();
  open('/groups/group-one?verdict=worthwhile');
  const brand = within(appBar()).getByRole('link', { name: copy.app.productName });
  await waitFor(() => {
    expect(brand).toHaveAttribute('aria-current', 'page');
  });
  fireEvent.click(brand);
  expect(location.search).toBe('?verdict=worthwhile');
});

type TwoGroups = {
  first: PurchaseGroup;
  owner: Person;
  second: PurchaseGroup;
  worker: LocalWorker;
};
