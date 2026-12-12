import { screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { GroupWithHouse } from '#tests/support/api-client';
import { copy } from '#source/client/copy';
import { screenCopy } from '#source/client/texts/screen-copy';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { groupWithHouse } from '#tests/support/api-client';

async function groupWithLot(): Promise<GroupWithHouse> {
  return groupWithHouse(serveLocalWorker().ports);
}

test('drops a parameter that no page reads', async () => {
  const { groupId } = await groupWithLot();
  openApplication(`/groups/${groupId}?foo=bar`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  await waitFor(() => {
    expect(window.location.search).toBe('');
  });
});

test('drops a dialog route that no dialog of the page answers to', async () => {
  const { groupId } = await groupWithLot();
  openApplication(`/groups/${groupId}?dialog=nonexistent&dialog=edit-lot`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  await waitFor(() => {
    expect(window.location.search).toBe('');
  });
  expect(screen.queryByRole('dialog', { name: new RegExp(`^${copy.lot.edit}`, 'u') })).toBeNull();
});

test('keeps a dialog route on the page that has the dialog', async () => {
  const { opportunityId } = await groupWithLot();
  openApplication(`/opportunities/${opportunityId}?dialog=edit-lot&dialog=nonexistent`);
  await expect(
    screen.findByRole('dialog', { name: new RegExp(`^${copy.lot.edit}`, 'u') }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(window.location.search).toBe('?dialog=edit-lot');
  });
});

test('writes the lot filters back in their canonical form', async () => {
  const { groupId } = await groupWithLot();
  openApplication(`/groups/${groupId}?page=abc&bedrooms=-3&district=Centro&dialog=filters`);
  await expect(
    screen.findByRole('dialog', { name: screenCopy.filter.title }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(window.location.search).toBe('?neighborhood=Centro&dialog=filters');
  });
});
