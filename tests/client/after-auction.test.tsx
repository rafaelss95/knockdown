import { screen, within } from '@solidjs/testing-library';
import { expect, test } from 'vitest';
import { changeBidStatus, recordBid } from '#source/application/bids.ts';
import { importLots } from '#source/application/list-import.ts';
import { saveSaleTerms } from '#source/application/sale-terms.ts';
import { BidStatus } from '#source/domain/bid.ts';
import { emptySaleTerms } from '#source/domain/sale-terms.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { referenceDeal } from '#tests/support/deal-setup.ts';
import { sampleLot } from '#tests/support/ports.ts';

const FIRST_EMAIL = 'first@example.test';
const BID_IN_CENTS = 9_000_000;
const OTHER_ADDRESS = 'Rua Vizinha, 20';

test('lists the steps after winning and the documents for the resale', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  const recorded = await recordBid(ports, first, opportunity.id, BID_IN_CENTS, BidStatus.PLACED);
  await changeBidStatus(ports, first, opportunity.id, recorded.bid.id, BidStatus.WON);
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  const panel = await screen.findByRole('region', { name: 'Depois do arremate' });
  expect(within(panel).getByText('Pagar o lance')).toBeInTheDocument();
  expect(within(panel).getByText('Certidão negativa de IPTU')).toBeInTheDocument();
});

test('links the lots auctioned at the same time', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  await importLots(
    ports,
    first,
    opportunity.groupId,
    [sampleLot({ address: OTHER_ADDRESS, sourceIdentifier: 'other-lot' })],
    'other.csv',
  );
  const opportunities = await ports.opportunities.forGroup(opportunity.groupId);
  const other = opportunities.find((candidate) => candidate.id !== opportunity.id);
  const stage = { minimumPriceInCents: BID_IN_CENTS, startsAt: '10:00', startsOn: '2030-01-10' };
  await saveSaleTerms(ports, first, opportunity.id, { ...emptySaleTerms(), stages: [stage] });
  await saveSaleTerms(ports, first, other?.id ?? '', { ...emptySaleTerms(), stages: [stage] });
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  const link = await screen.findByRole('link', { name: OTHER_ADDRESS });
  expect(link).toHaveAttribute('href', `/opportunities/${other?.id ?? ''}`);
  expect(screen.getByText(/Mesmo horário de leilão que/u)).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Depois do arremate' })).toBeNull();
});
