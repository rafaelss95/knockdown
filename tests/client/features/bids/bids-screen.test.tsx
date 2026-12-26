import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Ports } from '#source/application/ports';
import { lotViewSchema } from '#source/application/scenario-editing';
import { copy, pageTitle } from '#source/client/copy';
import { bidProgressStatusLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { lotNumberText } from '#source/client/texts/sentences';
import { BidProgressStatus } from '#source/domain/bid';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, containing, moneyLabel, openDialog, typeInto } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, jsonOf } from '#tests/support/api-client';
import { FIRST_EMAIL, referenceDeal } from '#tests/support/deal-setup';
import { SAMPLE_ADDRESS } from '#tests/support/ports';
import { required } from '#tests/support/required';

const COLUMN_COUNT = 4;
const HIGH_BID_IN_CENTS = 12_000_000;

async function placeHighBid(ports: Ports, opportunityId: string): Promise<void> {
  await apiClient(ports, FIRST_EMAIL).post(`/api/opportunities/${opportunityId}/bids`, {
    amountInCents: HIGH_BID_IN_CENTS,
    isConfirmed: true,
    progressStatus: 'placed',
    terms: { depositInCents: null, paymentMethod: null, stageNumber: null },
  });
}

test('shows every lane of the triage with the lot in its own', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/funnel`);
  const card = await screen.findByRole('link', { name: containing(SAMPLE_ADDRESS) });
  expect(card).toHaveAttribute('href', `/opportunities/${opportunity.id}`);
  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(COLUMN_COUNT);
  const column = required(card.closest('section'));
  expect(within(column).getByRole('heading', { level: 2 })).toHaveTextContent(
    copy.funnel.laneTriage,
  );
  expect(card.closest('li')).toHaveTextContent('R$ 78.556,78');
  expect(within(appBar()).getByRole('link', { name: copy.funnel.title })).toHaveAttribute(
    'href',
    `/groups/${opportunity.groupId}/funnel`,
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('lists no bid at first and then the bids of the group with my share', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/bids`);
  await expect(screen.findByText(copy.bid.empty)).resolves.toBeVisible();
  await placeHighBid(ports, opportunity.id);
  cleanup();
  openApplication(`/groups/${opportunity.groupId}/bids`);
  const link = await screen.findByRole('link', { name: containing(SAMPLE_ADDRESS) });
  expect(screen.getByRole('columnheader', { name: copy.lot.name })).toBeVisible();
  const row = link.closest('tr');
  expect(row).toHaveTextContent('R$ 120.000,00');
  expect(row).toHaveTextContent(bidProgressStatusLabel(BidProgressStatus.PLACED));
  expect(row).toHaveTextContent(copy.bid.aboveCeiling);
  expect(document.title).toBe(pageTitle(copy.bid.title));
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('edits the amount and the progress status of a bid from the list', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  await placeHighBid(ports, opportunity.id);
  openApplication(`/groups/${opportunity.groupId}/bids`);
  const link = await screen.findByRole('link', { name: containing(SAMPLE_ADDRESS) });
  const row = link.closest('tr');
  const edit = await openDialog(required(row), copy.action.edit, copy.bid.edit);
  typeInto(within(edit).getByLabelText(moneyLabel(copy.bid.amount)), '110.000,00');
  await chooseOption(
    within(edit).getByLabelText(copy.bid.progressStatus),
    bidProgressStatusLabel(BidProgressStatus.WON),
  );
  fireEvent.click(within(edit).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(
      screen.getByRole('link', { name: containing(SAMPLE_ADDRESS) }).closest('tr'),
    ).toHaveTextContent('R$ 110.000,00');
  });
  await waitFor(() => {
    expect(
      screen.getByRole('link', { name: containing(SAMPLE_ADDRESS) }).closest('tr'),
    ).toHaveTextContent(bidProgressStatusLabel(BidProgressStatus.WON));
  });
});

test('removes a withdrawn bid and then the last one', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  await placeHighBid(ports, opportunity.id);
  const second = await jsonOf(
    lotViewSchema,
    apiClient(ports, FIRST_EMAIL).post(`/api/opportunities/${opportunity.id}/bids`, {
      amountInCents: HIGH_BID_IN_CENTS,
      isConfirmed: true,
      progressStatus: 'planned',
      terms: { depositInCents: null, paymentMethod: null, stageNumber: null },
    }),
  );
  const planned = second.bids.find((bid) => bid.progressStatus === BidProgressStatus.PLANNED);
  await apiClient(ports, FIRST_EMAIL).post(
    `/api/opportunities/${opportunity.id}/bids/${required(planned?.id)}/progress-status`,
    { progressStatus: 'withdrawn' },
  );
  openApplication(`/groups/${opportunity.groupId}/bids`);
  const withdrawnLabel = bidProgressStatusLabel(BidProgressStatus.WITHDRAWN);
  await expect(screen.findByText(withdrawnLabel)).resolves.toBeVisible();
  const withdrawn = required(screen.getByText(withdrawnLabel).closest('tr'));
  fireEvent.click(within(withdrawn).getByRole('button', { name: copy.action.remove }));
  fireEvent.click(
    within(await screen.findByRole('alertdialog', { name: copy.bid.remove })).getByRole('button', {
      name: copy.action.confirm,
    }),
  );
  await waitFor(() => {
    expect(screen.queryByText(withdrawnLabel)).toBeNull();
  });
  const current = screen.getByRole('link', { name: containing(SAMPLE_ADDRESS) }).closest('tr');
  fireEvent.click(within(required(current)).getByRole('button', { name: copy.action.remove }));
  const confirm = await screen.findByRole('alertdialog', { name: copy.bid.remove });
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(copy.bid.empty)).resolves.toBeVisible();
});

test('shows each bid as a lot card with its status beside the lot number', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  await placeHighBid(ports, opportunity.id);
  openApplication(`/groups/${opportunity.groupId}/bids`);
  fireEvent.click(await screen.findByRole('button', { name: copy.view.cards }));
  const link = await screen.findByRole('link', { name: containing(SAMPLE_ADDRESS) });
  const card = required(link.closest('li'));
  expect(within(card).getByText(screenCopy.photo.missing)).toBeVisible();
  const progressStatus = within(card).getByText(bidProgressStatusLabel(BidProgressStatus.PLACED));
  const number = within(card).getByText(lotNumberText(opportunity.lot.sourceIdentifier));
  expect(progressStatus.closest('.stack')).toBe(number.closest('.stack'));
  expect(card).toHaveTextContent(copy.bid.aboveCeiling);
  expect(within(card).getByRole('button', { name: copy.action.remove })).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});
