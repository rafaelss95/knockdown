import { waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { VerdictPanel } from '#source/client/features/lot/verdict-panel';
import { groupLotsPath } from '#source/client/paths';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { referenceDeal } from '#tests/support/deal-setup';

vi.mock(import('#source/client/features/lot/verdict-panel'), { spy: true });

test('draws the lot page once although the header learns the group from it', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, 'first@example.test');
  openApplication(`/opportunities/${opportunity.id}`);
  const groupLink = groupLotsPath(opportunity.groupId);
  await waitFor(() => {
    const links = within(appBar()).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toContain(groupLink);
  });
  expect(VerdictPanel).toHaveBeenCalledOnce();
});
