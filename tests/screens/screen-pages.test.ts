import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { array, object, parse, string } from 'valibot';
import { expect, test } from 'vitest';
import { repositoryRoot } from '#tests/repository-root';
import { recordScreenData } from '#tests/screens/screen-data';
import { screenPorts } from '#tests/screens/screen-ports';
import { required } from '#tests/support/required';

const routePattern = /<Route\s+element=\{<(?<screen>\w+) \/>\}\s+path="(?<path>[^"*]+)"/gu;
const redirectPattern = /Home|Redirect/u;
const pageSchema = object({ path: string() });
const pagesSchema = object({ pages: array(pageSchema) });

test('every screen of the router has a page in the screen checks', async () => {
  const { groupId, opportunityId } = await recordScreenData(screenPorts());
  const router = readFileSync(join(repositoryRoot(), 'source/client/router.tsx'), 'utf8');
  const configurationPath = join(repositoryRoot(), 'toolkit.config.json');
  const configuration: unknown = JSON.parse(readFileSync(configurationPath, 'utf8'));
  const checkedPaths = new Set(parse(pagesSchema, configuration).pages.map((page) => page.path));
  const screenPaths = [...router.matchAll(routePattern)]
    .filter((route) => !redirectPattern.test(required(route.groups?.screen)))
    .map((route) => required(route.groups?.path))
    .map((path) => path.replace(':groupId', groupId).replace(':opportunityId', opportunityId));
  expect(screenPaths.length).toBeGreaterThan(0);
  expect(screenPaths.filter((path) => !checkedPaths.has(path))).toStrictEqual([]);
});
