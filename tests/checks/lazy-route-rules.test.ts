import { join } from 'node:path';
import { expect, test } from 'vitest';
import { lazyRouteProblems } from '#source/checks/lazy-route-rules';

const ROUTER = join('/', 'repository', 'source', 'client', 'router.tsx');

test('loads every screen of the router on demand', () => {
  const text = [
    "const LotsScreen = lazy(async () => import('#source/client/features/lots/lots-screen'));",
    '<Route element={<LotsScreen />} path="/groups/:groupId" />',
    '<Route element={<BidsScreen />} path="/groups/:groupId/bids" />',
    '<Route element={<MissingScreen />} path="*" />',
  ].join('\n');
  expect(lazyRouteProblems(ROUTER, text)).toEqual([
    `${ROUTER} renders BidsScreen without lazy(); load every screen on demand`,
  ]);
  expect(lazyRouteProblems(join('/', 'repository', 'source', 'client', 'other.tsx'), text)).toEqual(
    [],
  );
});
