import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { CreatedLot } from '#source/contract/api';
import { castVote } from '#source/application/votes';
import {
  bidProgressStatusLabel,
  classificationTitle,
  copy,
  decisionSubjectLabel,
  outcomeLabel,
  purchaseStructureLabel,
  shareModeLabel,
} from '#source/client/copy';
import { BidProgressStatus } from '#source/domain/bid';
import { DecisionOutcome, DecisionSubject, VoteChoice } from '#source/domain/decision';
import { PurchaseStructure, ShareMode } from '#source/domain/group';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, dialogClosed, loadedDialog, openDialog } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { panelSection } from '#tests/client/sections';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client';
import { referenceDeal } from '#tests/support/deal-setup';
import { sampleCity, sampleStreetAddress } from '#tests/support/fake';

const FIRST_EMAIL = 'first@example.test';
const PRICE_IN_CENTS = 9_000_000;
const DEAL_MEMBER_COUNT = 3;
const PAGE_TIMEOUT_IN_MILLISECONDS = 3000;

async function openReferenceLot(): Promise<string> {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  await screen.findByRole('heading', { level: 1 });
  return opportunity.id;
}

async function openNewLot(): Promise<string> {
  const worker = serveLocalWorker();
  const client = apiClient(worker.ports);
  const created = await jsonOf<CreatedLot>(
    client.post(`${await newGroupPath(client)}/opportunities`, {
      address: sampleStreetAddress,
      city: sampleCity,
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  openApplication(`/opportunities/${created.opportunity.id}`);
  await screen.findByRole('heading', { level: 1 });
  return created.opportunity.id;
}

function appHeader(): HTMLElement {
  return document.querySelector('.page-header') ?? document.body;
}

function section(name: string): HTMLElement {
  return panelSection(name);
}

function type(field: HTMLElement, value: string): void {
  fireEvent.input(field, { target: { value } });
}

test('shows the deal of the group with the pocket limits, tasks, and records', async () => {
  await openReferenceLot();
  const deal = section(copy.deal.title);
  expect(within(deal).getAllByRole('listitem')).toHaveLength(DEAL_MEMBER_COUNT);
  expect(deal).toHaveTextContent(copy.deal.limitingMember);
  expect(section(copy.verdict.ceiling)).toHaveTextContent(copy.verdict.pocketBidLimit);
  const simulation = await openDialog(deal, copy.scenario.simulateGroup);
  expect(within(simulation).getByLabelText('Membro 1 · Aporte máximo (R$)')).toHaveValue(
    '40.000,00',
  );
  fireEvent.click(within(simulation).getByRole('button', { name: copy.scenario.runSimulation }));
  await expect(
    within(simulation).findByRole('heading', { name: copy.scenario.simulationResult }),
  ).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.keyDown(simulation, { key: 'Escape' });
  await dialogClosed();
  expect(section(copy.task.title)).toHaveTextContent(copy.task.reason);
  expect(section(copy.common.history)).toHaveTextContent('list.csv');
  expect(section(copy.lot.activity)).toHaveTextContent('Mostrar os');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('joins the deal, sets the shares, and changes a member', async () => {
  await openNewLot();
  fireEvent.click(within(section(copy.deal.title)).getByRole('button', { name: copy.deal.join }));
  const edit = await within(section(copy.deal.title)).findByRole('button', {
    name: 'Alterar owner',
  });
  const form = await openDialog(edit.closest('li') ?? document.body, 'Alterar owner');
  type(within(form).getByLabelText('Aporte máximo (R$)'), '40.000,00');
  await chooseOption(within(form).getByLabelText(copy.member.role), copy.bid.bidder);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(form).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(within(section(copy.deal.title)).getByRole('listitem')).toHaveTextContent(
      'owner · Titular do lance',
    );
  });
  await chooseOption(
    within(section(copy.deal.title)).getByLabelText(copy.deal.shareMode),
    'Proporcional ao aporte máximo',
  );
  await waitFor(() => {
    expect(within(section(copy.deal.title)).getByLabelText(copy.deal.shareMode)).toHaveTextContent(
      shareModeLabel(ShareMode.PROPORTIONAL),
    );
  });
  await chooseOption(
    within(section(copy.deal.title)).getByLabelText(copy.deal.shareMode),
    'Percentuais digitados',
  );
  await waitFor(() => {
    expect(section(copy.deal.title)).toHaveTextContent(
      'As cotas digitadas precisam somar 100,00%. Faltam:',
    );
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records the purchase structure and a vote to enter the auction', async () => {
  await openNewLot();
  const terms = await openDialog(section(copy.deal.terms), copy.deal.editTerms);
  await chooseOption(
    within(terms).getByLabelText(copy.deal.purchaseStructure),
    'Uma empresa dos membros',
  );
  type(within(terms).getByLabelText(copy.deal.exitRule), 'Vende ao grupo');
  fireEvent.click(within(terms).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(section(copy.deal.terms)).toHaveTextContent('Vende ao grupo');
  });
  expect(section(copy.deal.terms)).toHaveTextContent(
    purchaseStructureLabel(PurchaseStructure.COMPANY),
  );
  const auctionVote = within(section(copy.decision.voting)).getByRole('group', {
    name: decisionSubjectLabel(DecisionSubject.ENTER_AUCTION),
  });
  fireEvent.click(within(auctionVote).getByRole('button', { name: copy.decision.voteFor }));
  await waitFor(() => {
    const auction = within(section(copy.decision.voting))
      .getByText(decisionSubjectLabel(DecisionSubject.ENTER_AUCTION), { selector: '.text' })
      .closest('li');
    expect(
      within(auction ?? document.body)
        .getByText('owner')
        .closest('.pill'),
    ).toHaveAttribute('data-tone', 'success');
  });
  fireEvent.click(
    within(
      within(section(copy.decision.voting)).getByRole('group', {
        name: decisionSubjectLabel(DecisionSubject.ENTER_AUCTION),
      }),
    ).getByRole('button', { name: copy.decision.voteAgainst }),
  );
  await waitFor(() => {
    const auction = within(section(copy.decision.voting))
      .getByText(decisionSubjectLabel(DecisionSubject.ENTER_AUCTION), { selector: '.text' })
      .closest('li');
    expect(
      within(auction ?? document.body)
        .getByText('owner')
        .closest('.pill'),
    ).toHaveAttribute('data-tone', 'danger');
  });
  expect(section(copy.decision.voting)).toHaveTextContent(outcomeLabel(DecisionOutcome.REJECTED));
});

test('asks to confirm a placed bid, records it, and changes or removes it', async () => {
  await openReferenceLot();
  const bids = await openDialog(section(copy.bid.lotTitle), copy.bid.record);
  type(within(bids).getByLabelText('Caução (R$)'), 'muito');
  expect(within(bids).getByLabelText('Caução (R$)')).toHaveValue('');
  type(within(bids).getByLabelText('Caução (R$)'), '1,2,3');
  expect(within(bids).getByLabelText('Caução (R$)')).toHaveValue('1,23');
  type(within(bids).getByLabelText('Caução (R$)'), ',');
  fireEvent.click(within(bids).getByRole('button', { name: copy.action.save }));
  await expect(within(bids).findByRole('alert')).resolves.toHaveTextContent(
    'A caução precisa ser um valor de zero ou mais.',
  );
  type(within(bids).getByLabelText('Caução (R$)'), '5.000,00');
  await chooseOption(within(bids).getByLabelText(copy.bid.progressStatus), 'Feito');
  fireEvent.click(within(bids).getByRole('button', { name: copy.action.save }));
  const confirmation = await within(bids).findByRole('group');
  expect(confirmation).toHaveTextContent('R$ 78.556,78');
  expect(confirmation).toHaveTextContent('Caução R$ 5.000,00');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(confirmation).getByRole('button', { name: copy.bid.cancel }));
  await within(bids).findByLabelText('Caução (R$)');
  await chooseOption(within(bids).getByLabelText(copy.bid.progressStatus), 'Feito');
  fireEvent.click(within(bids).getByRole('button', { name: copy.action.save }));
  fireEvent.click(
    within(await within(bids).findByRole('group')).getByRole('button', {
      name: copy.bid.confirm,
    }),
  );
  await dialogClosed();
  await waitFor(() => {
    expect(within(section(copy.bid.lotTitle)).getByRole('listitem')).toHaveTextContent(
      bidProgressStatusLabel(BidProgressStatus.PLACED),
    );
  });
  fireEvent.click(
    within(section(copy.bid.lotTitle)).getByRole('button', {
      name: bidProgressStatusLabel(BidProgressStatus.OUTBID),
    }),
  );
  await waitFor(() => {
    expect(within(section(copy.bid.lotTitle)).getByRole('listitem')).toHaveTextContent(
      bidProgressStatusLabel(BidProgressStatus.OUTBID),
    );
  });
  fireEvent.click(
    within(section(copy.bid.lotTitle)).getByRole('button', { name: copy.action.remove }),
  );
  const removal = await screen.findByRole('alertdialog', { name: copy.bid.remove });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  expect(removal).toHaveTextContent('Tem certeza que deseja remover este lance?');
  fireEvent.click(within(removal).getByRole('button', { name: copy.action.confirm }));
  await waitFor(() => {
    expect(within(section(copy.bid.lotTitle)).queryByRole('listitem')).toBeNull();
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records a planned bid and moves the card by hand', async () => {
  await openNewLot();
  fireEvent.click(within(appHeader()).getByRole('button', { name: copy.bid.record }));
  const bids = await loadedDialog(await screen.findByRole('dialog', { name: copy.bid.record }));
  type(within(bids).getByLabelText('Lance (R$)'), '85.000,00');
  fireEvent.click(within(bids).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(within(section(copy.bid.lotTitle)).getByRole('listitem')).toHaveTextContent(
      'R$ 85.000,00 · Planejado',
    );
  });
  const move = await openDialog(
    section(copy.action.move),
    copy.action.move,
    classificationTitle(1),
  );
  fireEvent.click(within(move).getByRole('button', { name: copy.action.save }));
  await expect(within(move).findByRole('alert')).resolves.toHaveTextContent(
    'O card já está nessa coluna.',
  );
  await chooseOption(within(move).getByLabelText(copy.pipeline.title), copy.pipeline.laneAnalysis);
  fireEvent.click(within(move).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(screen.getByText(copy.pipeline.laneAnalysis, { selector: '.pill' })).toBeVisible();
  });
});

test('votes on the group ceiling and shows it frozen once everyone approves', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [, second, third] = people;
  if (second == null || third == null) {
    throw new RangeError('the deal needs three people');
  }
  await castVote(ports, second, opportunity.id, DecisionSubject.SET_CEILING, VoteChoice.FOR);
  await castVote(ports, third, opportunity.id, DecisionSubject.SET_CEILING, VoteChoice.FOR);
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  await screen.findByRole('heading', { level: 1 });
  const ceilingVote = await screen.findByRole(
    'group',
    { name: /^Votar no teto de R\$\s56\.425,89$/u },
    { timeout: PAGE_TIMEOUT_IN_MILLISECONDS },
  );
  expect(section(copy.decision.voting)).toHaveTextContent('Teto de lance de R$ 56.425,89');
  fireEvent.click(within(ceilingVote).getByRole('button', { name: copy.decision.voteFor }));
  await expect(
    within(section(copy.decision.voting)).findByText(
      /^Teto de R\$\s56\.425,89 aprovado em \d{2}\/\d{2} · número congelado$/u,
    ),
  ).resolves.toBeVisible();
});
