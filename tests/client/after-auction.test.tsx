import { screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { changeBidProgressStatus, recordBid } from '#source/application/bids';
import { saveSaleTerms } from '#source/application/sale-terms';
import { afterAuctionStepLabel, resaleDocumentLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { clashingAuctionText, clashingAuctionTitle } from '#source/client/texts/selection-texts';
import { AfterAuctionStep, ResaleDocument } from '#source/domain/after-auction';
import { BidProgressStatus } from '#source/domain/bid';
import { emptySaleTerms } from '#source/domain/sale-terms';
import { markupProblems } from '#tests/client/clean-markup';
import { containing } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { FIRST_EMAIL, referenceDeal } from '#tests/support/deal-setup';
import { importLots } from '#tests/support/lot-setup';
import { sampleLot } from '#tests/support/ports';
import { required } from '#tests/support/required';

const BID_IN_CENTS = 9_000_000;
const OTHER_ADDRESS = 'Rua Vizinha, 20';
const OTHER_LOT_COUNT = 2;
const THIRD_ADDRESS = 'Rua Terceira, 30';

test('lists the steps after winning and the documents for the resale', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  const recorded = await recordBid(ports, first, opportunity.id, {
    amountInCents: BID_IN_CENTS,
    progressStatus: BidProgressStatus.PLACED,
  });
  await changeBidProgressStatus(ports, first, opportunity.id, {
    bidId: recorded.id,
    progressStatus: BidProgressStatus.WON,
  });
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  const panel = await screen.findByRole('region', { name: screenCopy.checklist.afterAuction });
  expect(
    within(panel).getByText(afterAuctionStepLabel(AfterAuctionStep.PAY_BID)),
  ).toBeInTheDocument();
  expect(
    within(panel).getByText(resaleDocumentLabel(ResaleDocument.MUNICIPAL_TAX_CERTIFICATE)),
  ).toBeInTheDocument();
});

test('links the lots auctioned at the same time', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await importLots(ports, first, opportunity.groupId, {
    lots: [sampleLot({ address: OTHER_ADDRESS, sourceIdentifier: 'other-lot' })],
    origin: 'other.csv',
  });
  const opportunities = await ports.opportunities.forGroup(opportunity.groupId);
  const other = opportunities.find((candidate) => candidate.id !== opportunity.id);
  const stage = { minimumPriceInCents: BID_IN_CENTS, startsAt: '10:00', startsOn: '2030-01-10' };
  await saveSaleTerms(ports, first, opportunity.id, { ...emptySaleTerms(), stages: [stage] });
  await saveSaleTerms(ports, first, required(other?.id), { ...emptySaleTerms(), stages: [stage] });
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  const link = await screen.findByRole('link', { name: OTHER_ADDRESS });
  expect(link).toHaveAttribute('href', `/opportunities/${required(other?.id)}`);
  expect(screen.getByText(clashingAuctionTitle(1))).toBeVisible();
  const clashText = containing(clashingAuctionText(1));
  expect(screen.getByText(clashText)).toBeVisible();
  expect(screen.queryByRole('region', { name: screenCopy.checklist.afterAuction })).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('names every lot auctioned at the same time when there are several', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await importLots(ports, first, opportunity.groupId, {
    lots: [
      sampleLot({ address: OTHER_ADDRESS, sourceIdentifier: 'other-lot' }),
      sampleLot({ address: THIRD_ADDRESS, sourceIdentifier: 'third-lot' }),
    ],
    origin: 'others.csv',
  });
  const stage = { minimumPriceInCents: BID_IN_CENTS, startsAt: '10:00', startsOn: '2030-01-10' };
  for (const candidate of await ports.opportunities.forGroup(opportunity.groupId)) {
    await saveSaleTerms(ports, first, candidate.id, { ...emptySaleTerms(), stages: [stage] });
  }
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  await screen.findByRole('link', { name: THIRD_ADDRESS });
  expect(screen.getByRole('link', { name: OTHER_ADDRESS })).toBeVisible();
  expect(screen.getByText(clashingAuctionTitle(OTHER_LOT_COUNT))).toBeVisible();
  const clashText = containing(clashingAuctionText(OTHER_LOT_COUNT));
  expect(screen.getByText(clashText)).toBeVisible();
});
