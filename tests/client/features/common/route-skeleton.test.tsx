import { cleanup, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { SkeletonVariant } from '#source/client/design-system/skeleton';
import { ListView, saveListView } from '#source/client/design-system/view-preference';
import { ListScreen } from '#source/client/features/common/list-screen';
import { RouteShapeContext, RouteSkeleton } from '#source/client/features/common/route-skeleton';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { hasPart, partsIn } from '#tests/client/parts';
import { workerGroup } from '#tests/client/worker-lots';
import { apiClient, newGroupPath } from '#tests/support/api-client';
import { SAMPLE_CITY, SAMPLE_STREET_ADDRESS } from '#tests/support/fake';

const FIRST_PRICE_IN_CENTS = 9_000_000;
const SECOND_PRICE_IN_CENTS = 8_000_000;
const lotPricesInCents = [FIRST_PRICE_IN_CENTS, SECOND_PRICE_IN_CENTS] as const;
const STORED_ROW_COUNT = 2;

function watchSkeletons(): SkeletonShapes {
  const shapes = { hasCards: false, hasTable: false };
  const record = (): void => {
    shapes.hasCards ||= hasPart(document.body, 'skeleton-card');
    shapes.hasTable ||= hasPart(document.body, 'skeleton-head');
  };
  new MutationObserver(record).observe(document.body, { childList: true, subtree: true });
  return shapes;
}

test('draws the cards of the stored view from the first skeleton of the lots', async () => {
  const { groupId } = await workerGroup();
  saveListView(ListScreen.LOTS, ListView.CARDS);
  const shapes = watchSkeletons();
  openApplication(`/groups/${groupId}`);
  await expect(screen.findByRole('heading', { name: copy.lot.title })).resolves.toBeVisible();
  expect(shapes).toStrictEqual({ hasCards: true, hasTable: false });
});

test('draws the table of the stored view from the first skeleton of the lots', async () => {
  const { groupId } = await workerGroup();
  saveListView(ListScreen.LOTS, ListView.TABLE);
  const shapes = watchSkeletons();
  openApplication(`/groups/${groupId}`);
  await expect(screen.findByRole('heading', { name: copy.lot.title })).resolves.toBeVisible();
  expect(shapes).toStrictEqual({ hasCards: false, hasTable: true });
});

test('replays the rows the lots showed on the last visit', async () => {
  const worker = serveLocalWorker();
  const client = apiClient(worker.ports);
  const groupPath = await newGroupPath(client);
  for (const priceInCents of lotPricesInCents) {
    await client.post(`${groupPath}/opportunities`, {
      address: SAMPLE_STREET_ADDRESS,
      city: SAMPLE_CITY,
      kind: 'apartment',
      neighborhood: SAMPLE_CITY,
      priceInCents,
      saleType: 'judicial',
      state: 'to',
    });
  }
  saveListView(ListScreen.LOTS, ListView.TABLE);
  openApplication(groupPath.replace('/api', ''));
  await expect(screen.findAllByRole('row')).resolves.toHaveLength(lotPricesInCents.length + 1);
  cleanup();
  const rowCounts = new Set<number>();
  new MutationObserver(() => {
    rowCounts.add(partsIn(document.body, 'skeleton-item').length);
  }).observe(document.body, { childList: true, subtree: true });
  openApplication(groupPath.replace('/api', ''));
  await expect(screen.findByRole('heading', { name: copy.lot.title })).resolves.toBeVisible();
  expect([...rowCounts].find((count) => count > 0)).toBe(lotPricesInCents.length);
});

test('keeps only the stored parts of a shape that make sense', () => {
  const route = {
    path: '/sample',
    shape: { columnCount: 2, rowCount: 4, variant: SkeletonVariant.FORM },
  };
  const key = 'skeleton:wide:/sample';
  const draw = (): number => {
    const { container, unmount } = render(
      <RouteShapeContext value={route}>
        <RouteSkeleton />
      </RouteShapeContext>,
    );
    const rowCount = partsIn(container, 'skeleton-item').length;
    unmount();
    return rowCount;
  };
  localStorage.setItem(
    key,
    JSON.stringify({ hasActions: 'yes', rowCount: 2, sections: ['nowhere'], variant: 'grid' }),
  );
  expect(draw()).toBe(STORED_ROW_COUNT);
  for (const stored of ['{', 'null', '{"rowCount": -1}']) {
    localStorage.setItem(key, stored);
    expect(draw()).toBe(route.shape.rowCount);
  }
});

type SkeletonShapes = { hasCards: boolean; hasTable: boolean };
