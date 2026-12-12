import { cleanup, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { SkeletonVariant } from '#source/client/design-system/skeleton';
import { ListView, saveListView } from '#source/client/design-system/view-preference';
import { ListScreen } from '#source/client/features/common/list-screen';
import { RouteShapeContext, RouteSkeleton } from '#source/client/features/common/route-skeleton';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, newGroupPath } from '#tests/support/api-client';
import { sampleCity, sampleStreetAddress } from '#tests/support/fake';

const FIRST_PRICE_IN_CENTS = 9_000_000;
const SECOND_PRICE_IN_CENTS = 8_000_000;
const LOT_PRICES_IN_CENTS = [FIRST_PRICE_IN_CENTS, SECOND_PRICE_IN_CENTS] as const;
const STORED_ROW_COUNT = 2;

type SkeletonShapes = {
  hasCards: boolean;
  hasTable: boolean;
};

function watchSkeletons(): SkeletonShapes {
  const shapes = { hasCards: false, hasTable: false };
  const record = (): void => {
    shapes.hasCards ||= document.querySelector('.skeleton .skeleton-card') != null;
    shapes.hasTable ||= document.querySelector('.skeleton .skeleton-head') != null;
  };
  new MutationObserver(record).observe(document.body, { childList: true, subtree: true });
  return shapes;
}

test('draws the cards of the stored view from the first skeleton of the lots', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  saveListView(ListScreen.LOTS, ListView.CARDS);
  const shapes = watchSkeletons();
  openApplication(groupPath.replace('/api', ''));
  await expect(screen.findByRole('heading', { name: copy.lot.title })).resolves.toBeVisible();
  expect(shapes).toEqual({ hasCards: true, hasTable: false });
});

test('draws the table of the stored view from the first skeleton of the lots', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  saveListView(ListScreen.LOTS, ListView.TABLE);
  const shapes = watchSkeletons();
  openApplication(groupPath.replace('/api', ''));
  await expect(screen.findByRole('heading', { name: copy.lot.title })).resolves.toBeVisible();
  expect(shapes).toEqual({ hasCards: false, hasTable: true });
});

test('replays the rows the lots showed on the last visit', async () => {
  const worker = serveLocalWorker();
  const client = apiClient(worker.ports);
  const groupPath = await newGroupPath(client);
  for (const priceInCents of LOT_PRICES_IN_CENTS) {
    await client.post(`${groupPath}/opportunities`, {
      address: sampleStreetAddress,
      city: sampleCity,
      kind: 'apartment',
      neighborhood: sampleCity,
      priceInCents,
      saleType: 'judicial',
      state: 'to',
    });
  }
  saveListView(ListScreen.LOTS, ListView.TABLE);
  openApplication(groupPath.replace('/api', ''));
  await expect(screen.findAllByRole('row')).resolves.toHaveLength(LOT_PRICES_IN_CENTS.length + 1);
  cleanup();
  let firstRowCount: number | null = null;
  new MutationObserver(() => {
    const rows = document.querySelectorAll('.skeleton .skeleton-item');
    if (firstRowCount == null && rows.length > 0) {
      firstRowCount = rows.length;
    }
  }).observe(document.body, { childList: true, subtree: true });
  openApplication(groupPath.replace('/api', ''));
  await expect(screen.findByRole('heading', { name: copy.lot.title })).resolves.toBeVisible();
  expect(firstRowCount).toBe(LOT_PRICES_IN_CENTS.length);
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
    const rowCount = container.querySelectorAll('.skeleton-item').length;
    unmount();
    return rowCount;
  };
  window.localStorage.setItem(
    key,
    JSON.stringify({ hasActions: 'yes', rowCount: 2, sections: ['nowhere'], variant: 'grid' }),
  );
  expect(draw()).toBe(STORED_ROW_COUNT);
  for (const stored of ['{', 'null', '{"rowCount": -1}']) {
    window.localStorage.setItem(key, stored);
    expect(draw()).toBe(route.shape.rowCount);
  }
});
