import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { CreatedLot } from '#source/contract/api';
import { castVote } from '#source/application/votes';
import { copy } from '#source/client/copy';
import { DecisionSubject, VoteChoice } from '#source/domain/decision';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, dialogClosed, openDialog } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { panelSection } from '#tests/client/sections';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client';
import { referenceDeal } from '#tests/support/deal-setup';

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
      address: 'Rua A, 1',
      city: 'Aracaju',
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'se',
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
  const deal = section('Negócio: quem entrou');
  expect(within(deal).getAllByRole('listitem')).toHaveLength(DEAL_MEMBER_COUNT);
  expect(deal).toHaveTextContent(copy.limitingMember);
  expect(section('Teto do grupo')).toHaveTextContent(copy.pocketBidLimit);
  const simulation = await openDialog(deal, copy.simulateGroup);
  expect(within(simulation).getByLabelText('Membro 1 · Aporte máximo (R$)')).toHaveValue(
    '40.000,00',
  );
  fireEvent.click(within(simulation).getByRole('button', { name: copy.runSimulation }));
  await expect(
    within(simulation).findByRole('heading', { name: copy.simulationResult }),
  ).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.keyDown(simulation, { key: 'Escape' });
  await dialogClosed();
  expect(section('Pendências abertas')).toHaveTextContent(copy.taskReason);
  expect(section('Histórico')).toHaveTextContent('list.csv');
  expect(section('Tudo o que foi registrado neste lote')).toHaveTextContent('Mostrar os');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('joins the deal, sets the shares, and changes a member', async () => {
  await openNewLot();
  fireEvent.click(within(section('Negócio: quem entrou')).getByRole('button', { name: copy.join }));
  const edit = await within(section('Negócio: quem entrou')).findByRole('button', {
    name: 'Alterar owner',
  });
  const form = await openDialog(edit.closest('li') ?? document.body, 'Alterar owner');
  type(within(form).getByLabelText('Aporte máximo (R$)'), '40.000,00');
  await chooseOption(within(form).getByLabelText(copy.role), 'Titular do lance');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(form).getByRole('button', { name: copy.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(within(section('Negócio: quem entrou')).getByRole('listitem')).toHaveTextContent(
      'owner · Titular do lance',
    );
  });
  await chooseOption(
    within(section('Negócio: quem entrou')).getByLabelText(copy.shareMode),
    'Proporcional ao aporte máximo',
  );
  await waitFor(() => {
    expect(
      within(section('Negócio: quem entrou')).getByLabelText(copy.shareMode),
    ).toHaveTextContent('Proporcional ao aporte máximo');
  });
  await chooseOption(
    within(section('Negócio: quem entrou')).getByLabelText(copy.shareMode),
    'Percentuais digitados',
  );
  await waitFor(() => {
    expect(section('Negócio: quem entrou')).toHaveTextContent(
      'As cotas digitadas precisam somar 100,00%. Faltam:',
    );
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records the purchase structure and a vote to enter the auction', async () => {
  await openNewLot();
  const terms = await openDialog(
    section('Estrutura da compra e regra de saída'),
    'Alterar estrutura e regra de saída',
  );
  await chooseOption(
    within(terms).getByLabelText(copy.purchaseStructure),
    'Uma empresa dos membros',
  );
  type(within(terms).getByLabelText(copy.exitRule), 'Vende ao grupo');
  fireEvent.click(within(terms).getByRole('button', { name: copy.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(section('Estrutura da compra e regra de saída')).toHaveTextContent('Vende ao grupo');
  });
  expect(section('Estrutura da compra e regra de saída')).toHaveTextContent(
    'Uma empresa dos membros',
  );
  const auctionVote = within(section('Votação')).getByRole('group', {
    name: 'Dar lance neste leilão',
  });
  fireEvent.click(within(auctionVote).getByRole('button', { name: copy.voteFor }));
  await waitFor(() => {
    const auction = within(section('Votação'))
      .getByText('Dar lance neste leilão', { selector: '.text' })
      .closest('li');
    expect(
      within(auction ?? document.body)
        .getByText('owner')
        .closest('li'),
    ).toHaveAttribute('data-tone', 'success');
  });
  fireEvent.click(
    within(
      within(section('Votação')).getByRole('group', { name: 'Dar lance neste leilão' }),
    ).getByRole('button', { name: copy.voteAgainst }),
  );
  await waitFor(() => {
    const auction = within(section('Votação'))
      .getByText('Dar lance neste leilão', { selector: '.text' })
      .closest('li');
    expect(
      within(auction ?? document.body)
        .getByText('owner')
        .closest('li'),
    ).toHaveAttribute('data-tone', 'danger');
  });
  expect(section('Votação')).toHaveTextContent('Rejeitada');
});

test('asks to confirm a placed bid, records it, and changes or removes it', async () => {
  await openReferenceLot();
  const bids = await openDialog(section('Lances deste lote'), 'Registrar lance');
  type(within(bids).getByLabelText('Caução (R$)'), 'muito');
  expect(within(bids).getByLabelText('Caução (R$)')).toHaveValue('');
  type(within(bids).getByLabelText('Caução (R$)'), '1,2,3');
  expect(within(bids).getByLabelText('Caução (R$)')).toHaveValue('1,23');
  type(within(bids).getByLabelText('Caução (R$)'), ',');
  fireEvent.click(within(bids).getByRole('button', { name: copy.save }));
  await expect(within(bids).findByRole('alert')).resolves.toHaveTextContent(
    'A caução precisa ser um valor de zero ou mais.',
  );
  type(within(bids).getByLabelText('Caução (R$)'), '5.000,00');
  await chooseOption(within(bids).getByLabelText(copy.bidStatus), 'Feito');
  fireEvent.click(within(bids).getByRole('button', { name: copy.save }));
  const confirmation = await within(bids).findByRole('group');
  expect(confirmation).toHaveTextContent('R$ 78.556,78');
  expect(confirmation).toHaveTextContent('Caução R$ 5.000,00');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(confirmation).getByRole('button', { name: copy.cancelBid }));
  await within(bids).findByLabelText('Caução (R$)');
  await chooseOption(within(bids).getByLabelText(copy.bidStatus), 'Feito');
  fireEvent.click(within(bids).getByRole('button', { name: copy.save }));
  fireEvent.click(
    within(await within(bids).findByRole('group')).getByRole('button', {
      name: copy.confirmBid,
    }),
  );
  await dialogClosed();
  await waitFor(() => {
    expect(within(section('Lances deste lote')).getByRole('listitem')).toHaveTextContent('Feito');
  });
  fireEvent.click(within(section('Lances deste lote')).getByRole('button', { name: 'Superado' }));
  await waitFor(() => {
    expect(within(section('Lances deste lote')).getByRole('listitem')).toHaveTextContent(
      'Superado',
    );
  });
  fireEvent.click(within(section('Lances deste lote')).getByRole('button', { name: copy.remove }));
  const removal = await screen.findByRole('alertdialog', { name: copy.removeBid });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  expect(removal).toHaveTextContent('Tem certeza que deseja remover este lance?');
  fireEvent.click(within(removal).getByRole('button', { name: copy.confirm }));
  await waitFor(() => {
    expect(within(section('Lances deste lote')).queryByRole('listitem')).toBeNull();
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records a planned bid and moves the card by hand', async () => {
  await openNewLot();
  fireEvent.click(within(appHeader()).getByRole('button', { name: copy.recordBid }));
  const bids = await screen.findByRole('dialog', { name: copy.recordBid });
  type(within(bids).getByLabelText('Lance (R$)'), '85.000,00');
  fireEvent.click(within(bids).getByRole('button', { name: copy.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(within(section('Lances deste lote')).getByRole('listitem')).toHaveTextContent(
      'R$ 85.000,00 · Planejado',
    );
  });
  const move = await openDialog(section('Mover'), 'Mover');
  fireEvent.click(within(move).getByRole('button', { name: copy.move }));
  await expect(within(move).findByRole('alert')).resolves.toHaveTextContent(
    'O card já está nessa coluna.',
  );
  await chooseOption(within(move).getByLabelText(copy.pipeline), 'Em análise');
  fireEvent.click(within(move).getByRole('button', { name: copy.move }));
  await dialogClosed();
  await waitFor(() => {
    expect(screen.getByText(copy.laneAnalysis, { selector: '.pill' })).toBeVisible();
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
  expect(section('Votação')).toHaveTextContent('Teto de lance de R$ 56.425,89');
  fireEvent.click(within(ceilingVote).getByRole('button', { name: copy.voteFor }));
  await expect(
    within(section('Votação')).findByText(
      /^Teto de R\$\s56\.425,89 aprovado em \d{2}\/\d{2} · número congelado$/u,
    ),
  ).resolves.toBeVisible();
});
