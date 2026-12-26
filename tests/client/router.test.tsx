import { fireEvent, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { array, object, parse, string } from 'valibot';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { screenCopy } from '#source/client/texts/screen-copy';
import { LOT_TAB_PARAMETER } from '#source/contract/app-addresses';
import { startingWith } from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithHouse } from '#tests/client/worker-lots';
import { repositoryRoot } from '#tests/repository-root';
import { recordScreenData } from '#tests/screens/screen-data';
import { screenPorts } from '#tests/screens/screen-ports';
import { required } from '#tests/support/required';

const CHECK_TAB_SEARCH = `${LOT_TAB_PARAMETER}=check`;

test('drops a parameter that no page reads', async () => {
  const { groupId } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}?foo=bar`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  await waitFor(() => {
    expect(location.search).toBe('');
  });
});

test('drops a dialog route that no dialog of the page answers to', async () => {
  const { groupId } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}?dialog=nonexistent&dialog=edit-lot`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  await waitFor(() => {
    expect(location.search).toBe('');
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
    expect(location.search).toBe('?dialog=edit-lot');
  });
});

test('writes the lot filters back in their canonical form', async () => {
  const { groupId } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}?page=abc&bedrooms=-3&district=Centro&dialog=filters`);
  await expect(
    screen.findByRole('dialog', { name: screenCopy.filter.title }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(location.search).toBe('?neighborhood=Centro&dialog=filters');
  });
});

test('opens a dialog of the check tab from a direct link', async () => {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(`/opportunities/${opportunityId}?${CHECK_TAB_SEARCH}&dialog=new-debt`);
  await expect(
    screen.findByRole('dialog', { name: startingWith(screenCopy.debt.add) }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(location.search).toBe(`?${CHECK_TAB_SEARCH}&dialog=new-debt`);
  });
});

test('keeps the chosen lot tab in the address', async () => {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(`/opportunities/${opportunityId}`);
  fireEvent.click(await screen.findByRole('tab', { name: copy.lot.tabCheck }));
  await waitFor(() => {
    expect(location.search).toBe(`?${CHECK_TAB_SEARCH}`);
  });
  fireEvent.click(screen.getByRole('tab', { name: copy.lot.tabDecide }));
  await waitFor(() => {
    expect(location.search).toBe('');
  });
});

const ROUTE_PATTERN = /<Route\s+element=\{<(?<screen>\w+) \/>\}\s+path="(?<path>[^"*]+)"/gu;
const REDIRECT_PATTERN = /Home|Redirect/u;
const pageSchema = object({ path: string() });
const pagesSchema = object({ pages: array(pageSchema) });

test('every screen of the router has a page in the screen checks', async () => {
  const { groupId, opportunityId } = await recordScreenData(screenPorts());
  const router = readFileSync(join(repositoryRoot(), 'source/client/router.tsx'), 'utf8');
  const configurationPath = join(repositoryRoot(), 'toolkit.config.json');
  const configuration: unknown = JSON.parse(readFileSync(configurationPath, 'utf8'));
  const checkedPaths = new Set(parse(pagesSchema, configuration).pages.map((page) => page.path));
  const screenPaths = routedPaths(router).map((path) =>
    path.replace(':groupId', groupId).replace(':opportunityId', opportunityId),
  );
  expect(screenPaths.length).toBeGreaterThan(0);
  expect(screenPaths.filter((path) => !checkedPaths.has(path))).toStrictEqual([]);
});

function routedPaths(router: string): ReadonlyArray<string> {
  return [...router.matchAll(ROUTE_PATTERN)].flatMap(({ groups }) =>
    REDIRECT_PATTERN.test(required(groups?.screen)) ? [] : [required(groups?.path)],
  );
}
