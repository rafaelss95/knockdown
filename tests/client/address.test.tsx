import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { screenCopy } from '#source/client/texts/screen-copy';
import { LOT_TAB_PARAMETER } from '#source/contract/app-addresses';
import { startingWith } from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithHouse } from '#tests/client/worker-lots';

const CHECK_TAB_SEARCH = `${LOT_TAB_PARAMETER}=check`;

test('drops a parameter that no page reads', async () => {
  const { groupId } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}?foo=bar`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  await waitFor(() => {
    expect(window.location.search).toBe('');
  });
});

test('drops a dialog route that no dialog of the page answers to', async () => {
  const { groupId } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}?dialog=nonexistent&dialog=edit-lot`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  await waitFor(() => {
    expect(window.location.search).toBe('');
  });
  expect(screen.queryByRole('dialog', { name: startingWith(copy.lot.edit) })).toBeNull();
});

test('keeps a dialog route on the page that has the dialog', async () => {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(`/opportunities/${opportunityId}?dialog=edit-lot&dialog=nonexistent`);
  await expect(
    screen.findByRole('dialog', { name: startingWith(copy.lot.edit) }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(window.location.search).toBe('?dialog=edit-lot');
  });
});

test('writes the lot filters back in their canonical form', async () => {
  const { groupId } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}?page=abc&bedrooms=-3&district=Centro&dialog=filters`);
  await expect(
    screen.findByRole('dialog', { name: screenCopy.filter.title }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(window.location.search).toBe('?neighborhood=Centro&dialog=filters');
  });
});

test('opens a dialog of the check tab from a direct link', async () => {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(`/opportunities/${opportunityId}?${CHECK_TAB_SEARCH}&dialog=new-debt`);
  await expect(
    screen.findByRole('dialog', { name: startingWith(screenCopy.debt.add) }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(window.location.search).toBe(`?${CHECK_TAB_SEARCH}&dialog=new-debt`);
  });
});

test('keeps the chosen lot tab in the address', async () => {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(`/opportunities/${opportunityId}`);
  fireEvent.click(await screen.findByRole('tab', { name: copy.lot.tabCheck }));
  await waitFor(() => {
    expect(window.location.search).toBe(`?${CHECK_TAB_SEARCH}`);
  });
  fireEvent.click(screen.getByRole('tab', { name: copy.lot.tabDecide }));
  await waitFor(() => {
    expect(window.location.search).toBe('');
  });
});
