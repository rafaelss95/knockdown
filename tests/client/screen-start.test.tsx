import { screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { finishOnboarding } from '#source/client/onboarding';
import { startScreen } from '#source/client/screen-start';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { importedLot } from '#tests/support/lot-setup';

test.each([
  ['/', ''],
  ['/groups/:groupId', '?order=price&dialog=new-lot'],
  ['/groups/:groupId/funnel', ''],
  ['/opportunities/:opportunityId', '?dialog=new-bid'],
])('asks for the data of %s before the screen renders, and only once', async (pattern, search) => {
  const worker = serveLocalWorker();
  const { group, opportunity } = await importedLot(worker.ports);
  const { address, neighborhood } = opportunity.lot;
  const path = pattern.replace(':groupId', group.id).replace(':opportunityId', opportunity.id);
  finishOnboarding();
  startScreen(path, search);
  const started = [...worker.requests];
  expect(started).toContain('GET /api/groups');
  openApplication(`${path}${search}`);
  await waitFor(() => {
    expect(screen.getByRole('main', { hidden: true })).toHaveTextContent(
      new RegExp(`${address}|${neighborhood}`, 'u'),
    );
  });
  await worker.answered();
  for (const request of started) {
    expect(worker.requests.filter((each) => each === request)).toHaveLength(1);
  }
});
