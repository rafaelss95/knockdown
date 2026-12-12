import { screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { changeBidProgressStatus, recordBid } from '#source/application/bids';
import { importLots } from '#source/application/list-import';
import { saveSaleTerms } from '#source/application/sale-terms';
import { afterAuctionStepLabel, copy, resaleDocumentLabel } from '#source/client/copy';
import { AfterAuctionStep, ResaleDocument } from '#source/domain/after-auction';
import { BidProgressStatus } from '#source/domain/bid';
import { emptySaleTerms } from '#source/domain/sale-terms';
import { markupProblems } from '#tests/client/clean-markup';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { referenceDeal } from '#tests/support/deal-setup';
import { sampleLot } from '#tests/support/ports';

const FIRST_EMAIL = 'first@example.test';
const BID_IN_CENTS = 9_000_000;
const OTHER_ADDRESS = 'Rua Vizinha, 20';
const THIRD_ADDRESS = 'Rua Terceira, 30';

test('lists the steps after winning and the documents for the resale', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  const recorded = await recordBid(
    ports,
    first,
    opportunity.id,
    BID_IN_CENTS,
    BidProgressStatus.PLACED,
  );
  await changeBidProgressStatus(
    ports,
    first,
    opportunity.id,
    recorded.bid.id,
    BidProgressStatus.WON,
  );
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  const panel = await screen.findByRole('region', { name: copy.checklist.afterAuction });
  expect(
    within(panel).getByText(afterAuctionStepLabel(AfterAuctionStep.PAY_BID)),
  ).toBeInTheDocument();
  expect(
    within(panel).getByText(resaleDocumentLabel(ResaleDocument.MUNICIPAL_TAX_CERTIFICATE)),
  ).toBeInTheDocument();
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
  expect(screen.getByText('Outro leilão do mesmo horário')).toBeVisible();
  expect(
    screen.getByText(
      /O grupo não consegue acompanhar dois lances ao mesmo tempo\. Escolha qual dos dois o grupo quer:/u,
    ),
  ).toBeVisible();
  expect(screen.queryByRole('region', { name: copy.checklist.afterAuction })).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('names every lot auctioned at the same time when there are several', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  await importLots(
    ports,
    first,
    opportunity.groupId,
    [
      sampleLot({ address: OTHER_ADDRESS, sourceIdentifier: 'other-lot' }),
      sampleLot({ address: THIRD_ADDRESS, sourceIdentifier: 'third-lot' }),
    ],
    'others.csv',
  );
  const stage = { minimumPriceInCents: BID_IN_CENTS, startsAt: '10:00', startsOn: '2030-01-10' };
  for (const candidate of await ports.opportunities.forGroup(opportunity.groupId)) {
    await saveSaleTerms(ports, first, candidate.id, { ...emptySaleTerms(), stages: [stage] });
  }
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  await screen.findByRole('link', { name: THIRD_ADDRESS });
  expect(screen.getByRole('link', { name: OTHER_ADDRESS })).toBeVisible();
  expect(screen.getByText('Outros leilões do mesmo horário')).toBeVisible();
  expect(screen.getByText(/Escolha qual destes o grupo quer:/u)).toBeVisible();
});
