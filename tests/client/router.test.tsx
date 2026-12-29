import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { array, object, parse, string } from 'valibot';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DialogName, LOT_TAB_PARAMETER } from '#source/contract/app-addresses';
import { ListQueryName } from '#source/contract/list-query';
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

test('drops an invalid tab and keeps the valid one', async () => {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(`/opportunities/${opportunityId}?tab=nowhere&${CHECK_TAB_SEARCH}`);
  await waitFor(() => {
    expect(location.search).toBe(`?${CHECK_TAB_SEARCH}`);
  });
  await expect(
    screen.findByRole('tab', { name: copy.lot.tabCheck, selected: true }),
  ).resolves.toBeVisible();
});

test('drops a dialog with nothing left to show after a reload', async () => {
  const { groupId } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}?bedrooms=1&move`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  await waitFor(() => {
    expect(location.search).toBe('?bedrooms=1');
  });
});

test('opens the dialog of one item from its value and drops a value no item has', async () => {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(
    `/opportunities/${opportunityId}?${CHECK_TAB_SEARCH}&field=nowhere&field=floor&new-debt=nowhere`,
  );
  await expect(screen.findByRole('dialog')).resolves.toBeVisible();
  await waitFor(() => {
    expect(location.search).toBe(`?${CHECK_TAB_SEARCH}&field=floor`);
  });
});

test('no dialog shares its name with a filter or with the tab', () => {
  const pageNames = new Set<string>([LOT_TAB_PARAMETER, ...Object.values(ListQueryName)]);
  expect(Object.values(DialogName).filter((name) => pageNames.has(name))).toStrictEqual([]);
});

test('drops the old dialog parameter and a dialog the page does not have', async () => {
  const { groupId, opportunityId } = await workerGroupWithHouse();
  for (const address of [
    `/groups/${groupId}?nonexistent&edit-lot`,
    `/opportunities/${opportunityId}?dialog=edit-lot`,
  ]) {
    openApplication(address);
    await screen.findByRole('heading', { level: 1 });
    await waitFor(() => {
      expect(location.search).toBe('');
    });
    expect(screen.queryByRole('dialog', { name: startingWith(copy.lot.edit) })).toBeNull();
    cleanup();
  }
});

test('keeps a dialog route on the page that has the dialog', async () => {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(`/opportunities/${opportunityId}?edit-lot&nonexistent`);
  await expect(
    screen.findByRole('dialog', { name: startingWith(copy.lot.edit) }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(location.search).toBe('?edit-lot');
  });
});

test('writes the lot filters back in their canonical form', async () => {
  const { groupId } = await workerGroupWithHouse();
  openApplication(`/groups/${groupId}?page=abc&bedrooms=-3&district=Centro&filters`);
  await expect(
    screen.findByRole('dialog', { name: screenCopy.filter.title }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(location.search).toBe('?neighborhood=Centro&filters');
  });
});

test('opens a dialog of the check tab from a direct link', async () => {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(`/opportunities/${opportunityId}?${CHECK_TAB_SEARCH}&new-debt`);
  await expect(
    screen.findByRole('dialog', { name: startingWith(screenCopy.debt.add) }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(location.search).toBe(`?${CHECK_TAB_SEARCH}&new-debt`);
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
