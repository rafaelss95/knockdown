import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { array, object, parse, string } from 'valibot';
import { expect, test } from 'vitest';
import { repositoryRoot } from '#tests/repository-root';
import { recordScreenData } from '#tests/screens/screen-data';
import { screenPorts } from '#tests/screens/screen-ports';

const routePattern = /<Route\s+element=\{<(?<screen>\w+) \/>\}\s+path="(?<path>[^"*]+)"/gu;
const redirectPattern = /Home|Redirect/u;
const pagesSchema = object({ pages: array(object({ path: string() })) });

test('every screen of the router has a page in the screen checks', async () => {
  const { groupId, opportunityId } = await recordScreenData(screenPorts());
  const router = readFileSync(join(repositoryRoot(), 'source/client/router.tsx'), 'utf8');
  const configuration: unknown = JSON.parse(
    readFileSync(join(repositoryRoot(), 'toolkit.config.json'), 'utf8'),
  );
  const checkedPaths = parse(pagesSchema, configuration).pages.map((page) => page.path);
  const screenPaths = [...router.matchAll(routePattern)]
    .filter((route) => !redirectPattern.test(route.groups?.screen ?? ''))
    .map((route) => route.groups?.path ?? '')
    .map((path) => path.replace(':groupId', groupId).replace(':opportunityId', opportunityId));
  expect(screenPaths.length).toBeGreaterThan(0);
  expect(screenPaths.filter((path) => !checkedPaths.includes(path))).toEqual([]);
});
