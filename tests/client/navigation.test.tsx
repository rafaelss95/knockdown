import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { CreatedLot } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { dialogSearch } from '#source/client/dialog-routing';
import { contentKey } from '#source/client/keys';
import { groupsPath } from '#source/client/paths';
import { Store } from '#source/client/store';
import { markupProblems } from '#tests/client/clean-markup';
import { loadedDialog } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client';
import { sampleCity, sampleStreetAddress } from '#tests/support/fake';

const PRICE_IN_CENTS = 9_000_000;
const SECONDARY_BUTTON = 1;
const FIRST_VALUE = 1;
const SECOND_VALUE = 2;
const THIRD_VALUE = 3;

async function openLots(): Promise<string> {
  const worker = serveLocalWorker();
  const client = apiClient(worker.ports);
  const groupPath = await newGroupPath(client);
  await jsonOf<CreatedLot>(
    client.post(`${groupPath}/opportunities`, {
      address: sampleStreetAddress,
      city: sampleCity,
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  const groupId = groupPath.replace('/api/groups/', '');
  openApplication(`/groups/${groupId}`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  return groupId;
}

test('shows the lots as cards and keeps the choice for the next visit', async () => {
  await openLots();
  fireEvent.click(screen.getByRole('button', { name: copy.view.cards }));
  expect(screen.getByRole('button', { name: copy.view.cards })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const card =
    screen
      .getAllByRole('listitem')
      .find((item) => item.querySelector('a[href*="/opportunities/"]') != null) ?? document.body;
  const title = within(card).getByRole('link').textContent;
  expect(within(card).getByText(title, { selector: 'p' })).toBeInTheDocument();
  expect(card.querySelectorAll('a')).toHaveLength(1);
  expect(card.querySelector('a')).toHaveAttribute(
    'href',
    expect.stringContaining('/opportunities/'),
  );
  expect(window.localStorage.getItem('view:lots')).toBe('cards');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(screen.getByRole('button', { name: copy.view.table }));
  await expect(screen.findByRole('table')).resolves.toBeVisible();
});

test('follows a link inside the app without reloading the page', async () => {
  const groupId = await openLots();
  fireEvent.click(within(appBar()).getByRole('link', { name: copy.pipeline.triage }));
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/groups/${groupId}/pipeline`);
  });
});

test('keeps the navigation of the group while a lot of it loads', async () => {
  const groupId = await openLots();
  fireEvent.click(await screen.findByRole('link', { name: /^Casa/u }));
  expect(window.location.pathname).toMatch(/^\/opportunities\//u);
  expect(within(appBar()).getByRole('link', { name: copy.pipeline.triage })).toHaveAttribute(
    'href',
    `/groups/${groupId}/pipeline`,
  );
  await screen.findByRole('heading', { level: 1 });
  expect(within(appBar()).getByRole('link', { name: copy.pipeline.triage })).toBeVisible();
});

test('leaves the browser to open a link with a modifier key, another button, or another target', async () => {
  const groupId = await openLots();
  const link = within(appBar()).getByRole('link', { name: copy.pipeline.triage });
  fireEvent.click(link, { ctrlKey: true });
  fireEvent.click(link, { metaKey: true });
  fireEvent.click(link, { shiftKey: true });
  fireEvent.click(link, { altKey: true });
  fireEvent.click(link, { button: SECONDARY_BUTTON });
  link.setAttribute('target', '_blank');
  fireEvent.click(link);
  link.setAttribute('download', '');
  link.removeAttribute('target');
  fireEvent.click(link);
  expect(window.location.pathname).toBe(`/groups/${groupId}`);
});

test('leaves the server links, the other sites, and the anchors of the page to the browser', async () => {
  const groupId = await openLots();
  const link = within(appBar()).getByRole('link', { name: copy.pipeline.triage });
  for (const href of [
    '/api/groups',
    '/cdn-cgi/access/logout',
    'https://example.test/',
    '#content',
  ]) {
    link.setAttribute('href', href);
    fireEvent.click(link);
  }
  link.setAttribute('href', `/groups/${groupId}/pipeline`);
  link.addEventListener('click', (event) => {
    event.preventDefault();
  });
  fireEvent.click(link);
  fireEvent.click(document.body);
  expect(window.location.pathname).toBe(`/groups/${groupId}`);
});

test('keys a value by its content and tells listeners only about a real change', () => {
  expect(contentKey({ id: 'a' })).toBe('{"id":"a"}');
  expect(contentKey(() => null)).toBe('');
  const store = new Store(FIRST_VALUE);
  let calls = 0;
  const stop = store.subscribe(() => {
    calls += 1;
  });
  store.change(FIRST_VALUE);
  store.change(SECOND_VALUE);
  stop();
  store.change(THIRD_VALUE);
  expect(calls).toBe(1);
  expect(store.current()).toBe(THIRD_VALUE);
});

test('writes an open dialog into the address and opens the dialog an address names', async () => {
  const worker = serveLocalWorker();
  openApplication(`${groupsPath()}${dialogSearch('new-group')}`);
  const dialog = await loadedDialog(await screen.findByRole('dialog', { name: copy.group.create }));
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(window.location.search).toBe('');
  });
  expect(screen.queryByRole('dialog', { name: copy.group.create })).toBeNull();
  const requestCount = worker.requests.length;
  fireEvent.click(screen.getByRole('button', { name: copy.group.create }));
  await expect(screen.findByRole('dialog', { name: copy.group.create })).resolves.toBeVisible();
  await waitFor(() => {
    expect(window.location.search).toBe(dialogSearch('new-group'));
  });
  expect(window.location.pathname).toBe(groupsPath());
  expect(worker.requests).toHaveLength(requestCount);
});
