import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { dialogSearch } from '#source/client/dialog-routing';
import { contentKey } from '#source/client/keys';
import { groupsPath } from '#source/client/paths';
import { Store } from '#source/client/store';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { PropertyKind } from '#source/domain/lot';
import { markupProblems } from '#tests/client/clean-markup';
import { loadedDialog, startingWith } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { workerGroupWithHouse } from '#tests/client/worker-lots';
import { required } from '#tests/support/required';

const LINK_AND_TITLE = 2;
const FIRST_VALUE = 1;
const SECOND_VALUE = 2;
const THIRD_VALUE = 3;

async function openLots(): Promise<string> {
  const { groupId } = await workerGroupWithHouse();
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
  const card = required(
    screen.getAllByRole('listitem').find((item) =>
      within(item)
        .queryAllByRole('link')
        .some((link) => link.getAttribute('href')?.includes('/opportunities/') === true),
    ),
  );
  const title = within(card).getByRole('link', { hidden: true }).textContent;
  expect(within(card).getAllByText(title)).toHaveLength(LINK_AND_TITLE);
  expect(within(card).getByRole('link')).toHaveAttribute(
    'href',
    expect.stringContaining('/opportunities/'),
  );
  expect(localStorage.getItem('view:lots')).toBe('cards');
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(screen.getByRole('button', { name: copy.view.table }));
  await expect(screen.findByRole('table')).resolves.toBeVisible();
});

test('follows a link inside the app without reloading the page', async () => {
  const groupId = await openLots();
  fireEvent.click(within(appBar()).getByRole('link', { name: copy.funnel.title }));
  await waitFor(() => {
    expect(location.pathname).toBe(`/groups/${groupId}/funnel`);
  });
});

test('keeps the navigation of the group while a lot of it loads', async () => {
  const groupId = await openLots();
  const houseName = startingWith(propertyKindLabel(PropertyKind.HOUSE));
  fireEvent.click(await screen.findByRole('link', { name: houseName }));
  expect(location.pathname).toMatch(/^\/opportunities\//u);
  expect(within(appBar()).getByRole('link', { name: copy.funnel.title })).toHaveAttribute(
    'href',
    `/groups/${groupId}/funnel`,
  );
  await screen.findByRole('heading', { level: 1 });
  expect(within(appBar()).getByRole('link', { name: copy.funnel.title })).toBeVisible();
});

test('leaves the browser to open a link with a modifier key, another button, or another target', async () => {
  const groupId = await openLots();
  const link = within(appBar()).getByRole('link', { name: copy.funnel.title });
  fireEvent.click(link, { ctrlKey: true });
  fireEvent.click(link, { metaKey: true });
  fireEvent.click(link, { shiftKey: true });
  fireEvent.click(link, { altKey: true });
  fireEvent.click(link, { button: 1 });
  link.setAttribute('target', '_blank');
  fireEvent.click(link);
  link.setAttribute('download', '');
  link.removeAttribute('target');
  fireEvent.click(link);
  expect(location.pathname).toBe(`/groups/${groupId}`);
});

test('leaves the server links, the other sites, and the anchors of the page to the browser', async () => {
  const groupId = await openLots();
  const link = within(appBar()).getByRole('link', { name: copy.funnel.title });
  for (const href of [
    '/api/groups',
    '/cdn-cgi/access/logout',
    'https://example.test/',
    '#content',
  ]) {
    link.setAttribute('href', href);
    fireEvent.click(link);
  }
  link.setAttribute('href', `/groups/${groupId}/funnel`);
  link.addEventListener('click', (event) => {
    event.preventDefault();
  });
  fireEvent.click(link);
  fireEvent.click(document.body);
  expect(location.pathname).toBe(`/groups/${groupId}`);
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
    expect(location.search).toBe('');
  });
  expect(screen.queryByRole('dialog', { name: copy.group.create })).toBeNull();
  const requestCount = worker.requests.length;
  fireEvent.click(screen.getByRole('button', { name: copy.group.create }));
  await expect(screen.findByRole('dialog', { name: copy.group.create })).resolves.toBeVisible();
  await waitFor(() => {
    expect(location.search).toBe(dialogSearch('new-group'));
  });
  expect(location.pathname).toBe(groupsPath());
  expect(worker.requests).toHaveLength(requestCount);
});
