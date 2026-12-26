import { screen } from '@testing-library/react';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithHouse } from '#tests/client/worker-lots';

export async function openNewLot(): Promise<void> {
  const { opportunityId } = await workerGroupWithHouse();
  await import('#source/client/features/lot/lot-screen');
  openApplication(`/opportunities/${opportunityId}`);
  await screen.findByRole('heading', { level: 1 });
}
