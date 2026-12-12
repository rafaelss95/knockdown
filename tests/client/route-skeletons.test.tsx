import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { ListView, saveListView } from '#source/client/design-system/view-preference';
import { LOTS_SCREEN } from '#source/client/features/common/screen-skeletons';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, newGroupPath } from '#tests/support/api-client';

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
  saveListView(LOTS_SCREEN, ListView.CARDS);
  const shapes = watchSkeletons();
  openApplication(groupPath.replace('/api', ''));
  await expect(screen.findByRole('heading', { name: copy.lots })).resolves.toBeVisible();
  expect(shapes).toEqual({ hasCards: true, hasTable: false });
});

test('draws the table of the stored view from the first skeleton of the lots', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  saveListView(LOTS_SCREEN, ListView.TABLE);
  const shapes = watchSkeletons();
  openApplication(groupPath.replace('/api', ''));
  await expect(screen.findByRole('heading', { name: copy.lots })).resolves.toBeVisible();
  expect(shapes).toEqual({ hasCards: false, hasTable: true });
});
