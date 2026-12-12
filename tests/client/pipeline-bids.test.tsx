import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { LotPageView } from '#source/contract/api';
import { bidProgressStatusLabel, copy, lotNumberText } from '#source/client/copy';
import { BidProgressStatus } from '#source/domain/bid';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, openDialog } from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, jsonOf } from '#tests/support/api-client';
import { referenceDeal } from '#tests/support/deal-setup';
import { containing } from '#tests/support/fake';
import { sampleAddress } from '#tests/support/ports';

const FIRST_EMAIL = 'first@example.test';
const COLUMN_COUNT = 4;
const HIGH_BID_IN_CENTS = 12_000_000;

test('shows every lane of the triage with the lot in its own', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/pipeline`);
  const card = await screen.findByRole('link', { name: containing(sampleAddress) });
  expect(card).toHaveAttribute('href', `/opportunities/${opportunity.id}`);
  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(COLUMN_COUNT);
  const column = card.closest('section') ?? document.body;
  expect(within(column).getByRole('heading', { level: 2 })).toHaveTextContent(
    copy.pipeline.laneTriage,
  );
  expect(card.closest('li')).toHaveTextContent('R$ 78.556,78');
  expect(within(appBar()).getByRole('link', { name: copy.pipeline.triage })).toHaveAttribute(
    'href',
    `/groups/${opportunity.groupId}/pipeline`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('sends an old triage link to the pipeline of the group', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/board`);
  await screen.findByRole('link', { name: containing(sampleAddress) });
  expect(window.location.pathname).toBe(`/groups/${opportunity.groupId}/pipeline`);
});

test('lists no bid at first and then the bids of the group with my share', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/bids`);
  await expect(screen.findByText(copy.bid.empty)).resolves.toBeVisible();
  await apiClient(ports, FIRST_EMAIL).post(`/api/opportunities/${opportunity.id}/bids`, {
    amountInCents: HIGH_BID_IN_CENTS,
    isConfirmed: true,
    progressStatus: 'placed',
    terms: { depositInCents: null, paymentMethod: null, stageNumber: null },
  });
  cleanup();
  openApplication(`/groups/${opportunity.groupId}/bids`);
  const link = await screen.findByRole('link', { name: containing(sampleAddress) });
  expect(screen.getByRole('columnheader', { name: copy.lot.name })).toBeVisible();
  const row = link.closest('tr');
  expect(row).toHaveTextContent('R$ 120.000,00');
  expect(row).toHaveTextContent(bidProgressStatusLabel(BidProgressStatus.PLACED));
  expect(row).toHaveTextContent(copy.bid.aboveCeiling);
  expect(document.title).toBe('Meus lances · knockdown');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  const edit = await openDialog(row ?? document.body, copy.action.edit, copy.bid.edit);
  fireEvent.input(within(edit).getByLabelText('Lance (R$)'), {
    target: { value: '110.000,00' },
  });
  await chooseOption(
    within(edit).getByLabelText(copy.bid.progressStatus),
    bidProgressStatusLabel(BidProgressStatus.WON),
  );
  fireEvent.click(within(edit).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(
      screen.getByRole('link', { name: containing(sampleAddress) }).closest('tr'),
    ).toHaveTextContent('R$ 110.000,00');
  });
  await waitFor(() => {
    expect(
      screen.getByRole('link', { name: containing(sampleAddress) }).closest('tr'),
    ).toHaveTextContent(bidProgressStatusLabel(BidProgressStatus.WON));
  });
  const second = await jsonOf<LotPageView>(
    apiClient(ports, FIRST_EMAIL).post(`/api/opportunities/${opportunity.id}/bids`, {
      amountInCents: HIGH_BID_IN_CENTS,
      isConfirmed: true,
      progressStatus: 'planned',
      terms: { depositInCents: null, paymentMethod: null, stageNumber: null },
    }),
  );
  const planned = second.bids.find((bid) => bid.progressStatus === 'planned');
  await apiClient(ports, FIRST_EMAIL).post(
    `/api/opportunities/${opportunity.id}/bids/${planned?.id ?? ''}/progress-status`,
    { progressStatus: 'withdrawn' },
  );
  cleanup();
  openApplication(`/groups/${opportunity.groupId}/bids`);
  await expect(
    screen.findByText(bidProgressStatusLabel(BidProgressStatus.WITHDRAWN)),
  ).resolves.toBeVisible();
  fireEvent.click(
    within(
      screen.getByText(bidProgressStatusLabel(BidProgressStatus.WITHDRAWN)).closest('tr') ??
        document.body,
    ).getByRole('button', {
      name: copy.action.remove,
    }),
  );
  fireEvent.click(
    within(await screen.findByRole('alertdialog', { name: copy.bid.remove })).getByRole('button', {
      name: copy.action.confirm,
    }),
  );
  await waitFor(() => {
    expect(screen.queryByText(bidProgressStatusLabel(BidProgressStatus.WITHDRAWN))).toBeNull();
  });
  const current = screen.getByRole('link', { name: containing(sampleAddress) }).closest('tr');
  fireEvent.click(
    within(current ?? document.body).getByRole('button', { name: copy.action.remove }),
  );
  const confirm = await screen.findByRole('alertdialog', { name: copy.bid.remove });
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(copy.bid.empty)).resolves.toBeVisible();
});

test('shows each bid as a lot card with its status beside the lot number', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  await apiClient(ports, FIRST_EMAIL).post(`/api/opportunities/${opportunity.id}/bids`, {
    amountInCents: HIGH_BID_IN_CENTS,
    isConfirmed: true,
    progressStatus: 'placed',
    terms: { depositInCents: null, paymentMethod: null, stageNumber: null },
  });
  openApplication(`/groups/${opportunity.groupId}/bids`);
  fireEvent.click(await screen.findByRole('button', { name: copy.view.cards }));
  const link = await screen.findByRole('link', { name: containing(sampleAddress) });
  const card = link.closest('li') ?? document.body;
  expect(within(card).getByText(copy.photo.missing)).toBeVisible();
  const progressStatus = within(card).getByText(bidProgressStatusLabel(BidProgressStatus.PLACED));
  const number = within(card).getByText(lotNumberText(opportunity.lot.sourceIdentifier));
  expect(progressStatus.closest('.stack')).toBe(number.closest('.stack'));
  expect(card).toHaveTextContent(copy.bid.aboveCeiling);
  expect(within(card).getByRole('button', { name: copy.action.remove })).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
