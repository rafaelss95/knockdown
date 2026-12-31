import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { castVote } from '#source/application/votes';
import { copy } from '#source/client/copy';
import { formatMoney } from '#source/client/format';
import {
  approvedCeilingText,
  ceilingProposalText,
  ceilingVoteText,
} from '#source/client/texts/decision-texts';
import {
  bidProgressStatusLabel,
  decisionSubjectLabel,
  groupProblemLabel,
  outcomeLabel,
  purchaseStructureLabel,
  roleLabel,
  shareModeLabel,
} from '#source/client/texts/group-labels';
import { editMemberText } from '#source/client/texts/group-texts';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { moveLotsTitle } from '#source/client/texts/selection-texts';
import { entryCountText } from '#source/client/texts/sentences';
import { BidProgressStatus } from '#source/domain/bid';
import { DecisionOutcome, DecisionSubject, VoteChoice } from '#source/domain/decision';
import { GroupProblem, MemberRole, PurchaseStructure, ShareMode } from '#source/domain/group';
import { markupProblems } from '#tests/client/clean-markup';
import {
  asShown,
  chooseOption,
  dialogClosed,
  moneyLabel,
  openDialog,
  typeInto,
  withAnyShortDate,
} from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { partAround, partWithText, roleAround } from '#tests/client/parts';
import { panelSection } from '#tests/client/sections';
import { workerGroupWithHouse } from '#tests/client/worker-lots';
import { FIRST_EMAIL, referenceDeal } from '#tests/support/deal-setup';
import { required } from '#tests/support/required';

const ACTIVITY_ENTRY_COUNT = 21;
const CEILING_IN_CENTS = 5_642_589;
const DEPOSIT_LABEL = moneyLabel(copy.bid.deposit);
const EXIT_RULE = 'Vende ao grupo';
const OWNER_NAME = 'owner';
const DEAL_MEMBER_COUNT = 3;

async function openReferenceLot(): Promise<void> {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  await screen.findByRole('heading', { level: 1 });
}

async function openNewLot(): Promise<void> {
  const { opportunityId } = await workerGroupWithHouse();
  openApplication(`/opportunities/${opportunityId}`);
  await screen.findByRole('heading', { level: 1 });
}

function appHeader(): HTMLElement {
  return screen.getByTestId('page-header');
}

async function auctionVoteShown(tone: string): Promise<void> {
  await waitFor(() => {
    const votingPanel = panelSection(screenCopy.decision.voting);
    const enterAuctionLabel = decisionSubjectLabel(DecisionSubject.ENTER_AUCTION);
    const auction = required(
      within(votingPanel)
        .getAllByRole('listitem')
        .find((item) => within(item).queryByText(enterAuctionLabel) != null),
    );
    expect(partAround(within(auction).getByText('owner'), 'pill')).toHaveAttribute(
      'data-tone',
      tone,
    );
  });
}

test('shows the deal of the group with the pocket limits, tasks, and records', async () => {
  await openReferenceLot();
  const deal = panelSection(screenCopy.deal.title);
  expect(within(deal).getAllByRole('listitem')).toHaveLength(DEAL_MEMBER_COUNT);
  expect(deal).toHaveTextContent(screenCopy.deal.limitingMember);
  expect(panelSection(screenCopy.verdict.ceiling)).toHaveTextContent(
    screenCopy.verdict.pocketBidLimit,
  );
  const simulation = await openDialog(deal, screenCopy.scenario.simulateGroup);
  expect(
    within(
      within(simulation).getByRole('group', { name: `${screenCopy.member.title} 1` }),
    ).getByLabelText(moneyLabel(screenCopy.deal.maximumContribution)),
  ).toHaveValue('40.000,00');
  fireEvent.click(
    within(simulation).getByRole('button', { name: screenCopy.scenario.runSimulation }),
  );
  await expect(
    within(simulation).findByRole('heading', { name: screenCopy.scenario.simulationResult }),
  ).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.keyDown(simulation, { key: 'Escape' });
  await dialogClosed();
  expect(panelSection(screenCopy.task.title)).toHaveTextContent(screenCopy.task.reason);
  expect(panelSection(copy.common.history)).toHaveTextContent('list.csv');
  expect(panelSection(copy.lot.activity)).toHaveTextContent(entryCountText(ACTIVITY_ENTRY_COUNT));
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('joins the deal, sets the shares, and changes a member', async () => {
  await openNewLot();
  fireEvent.click(
    within(panelSection(screenCopy.deal.title)).getByRole('button', { name: screenCopy.deal.join }),
  );
  const edit = await within(panelSection(screenCopy.deal.title)).findByRole('button', {
    name: editMemberText(OWNER_NAME),
  });
  const form = await openDialog(roleAround(edit, 'listitem'), editMemberText(OWNER_NAME));
  typeInto(
    within(form).getByLabelText(moneyLabel(screenCopy.deal.maximumContribution)),
    '40.000,00',
  );
  await chooseOption(within(form).getByLabelText(screenCopy.member.role), copy.bid.bidder);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(within(form).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(within(panelSection(screenCopy.deal.title)).getByRole('listitem')).toHaveTextContent(
      `${OWNER_NAME} · ${roleLabel(MemberRole.BIDDER)}`,
    );
  });
  await chooseOption(
    within(panelSection(screenCopy.deal.title)).getByLabelText(screenCopy.deal.shareMode),
    shareModeLabel(ShareMode.PROPORTIONAL),
  );
  await waitFor(() => {
    expect(
      within(panelSection(screenCopy.deal.title)).getByLabelText(screenCopy.deal.shareMode),
    ).toHaveTextContent(shareModeLabel(ShareMode.PROPORTIONAL));
  });
  await chooseOption(
    within(panelSection(screenCopy.deal.title)).getByLabelText(screenCopy.deal.shareMode),
    shareModeLabel(ShareMode.TYPED),
  );
  await waitFor(() => {
    expect(panelSection(screenCopy.deal.title)).toHaveTextContent(
      groupProblemLabel(GroupProblem.TYPED_SHARES_TOTAL),
    );
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('records the purchase structure and a vote to enter the auction', async () => {
  await openNewLot();
  const terms = await openDialog(panelSection(screenCopy.deal.terms), screenCopy.deal.editTerms);
  await chooseOption(
    within(terms).getByLabelText(screenCopy.deal.purchaseStructure),
    purchaseStructureLabel(PurchaseStructure.COMPANY),
  );
  typeInto(within(terms).getByLabelText(screenCopy.deal.exitRule), EXIT_RULE);
  fireEvent.click(within(terms).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(panelSection(screenCopy.deal.terms)).toHaveTextContent(EXIT_RULE);
  });
  expect(panelSection(screenCopy.deal.terms)).toHaveTextContent(
    purchaseStructureLabel(PurchaseStructure.COMPANY),
  );
  const votingPanel = panelSection(screenCopy.decision.voting);
  const enterAuctionLabel = decisionSubjectLabel(DecisionSubject.ENTER_AUCTION);
  const auctionVote = within(votingPanel).getByRole('group', { name: enterAuctionLabel });
  fireEvent.click(within(auctionVote).getByRole('button', { name: screenCopy.decision.voteFor }));
  await auctionVoteShown('success');
  fireEvent.click(
    within(within(votingPanel).getByRole('group', { name: enterAuctionLabel })).getByRole(
      'button',
      { name: screenCopy.decision.voteAgainst },
    ),
  );
  await auctionVoteShown('danger');
  expect(votingPanel).toHaveTextContent(outcomeLabel(DecisionOutcome.REJECTED));
});

test('asks to confirm a placed bid and records it', async () => {
  await openReferenceLot();
  const bids = await openDialog(panelSection(copy.bid.lotTitle), copy.bid.record);
  typeInto(within(bids).getByLabelText(DEPOSIT_LABEL), 'muito');
  expect(within(bids).getByLabelText(DEPOSIT_LABEL)).toHaveValue('');
  typeInto(within(bids).getByLabelText(DEPOSIT_LABEL), '1,2,3');
  expect(within(bids).getByLabelText(DEPOSIT_LABEL)).toHaveValue('1,23');
  typeInto(within(bids).getByLabelText(DEPOSIT_LABEL), ',');
  fireEvent.click(within(bids).getByRole('button', { name: copy.action.save }));
  await expect(within(bids).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['bid-deposit']),
  );
  typeInto(within(bids).getByLabelText(DEPOSIT_LABEL), '5.000,00');
  await savedAsPlaced(bids);
  const confirmation = await within(bids).findByRole('group');
  expect(confirmation).toHaveTextContent('R$ 78.556,78');
  expect(confirmation).toHaveTextContent(`${copy.bid.deposit} R$ 5.000,00`);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(within(confirmation).getByRole('button', { name: copy.bid.cancel }));
  await within(bids).findByLabelText(DEPOSIT_LABEL);
  await savedAsPlaced(bids);
  fireEvent.click(
    within(await within(bids).findByRole('group')).getByRole('button', { name: copy.bid.confirm }),
  );
  await dialogClosed();
  await waitFor(() => {
    expect(within(panelSection(copy.bid.lotTitle)).getByRole('listitem')).toHaveTextContent(
      bidProgressStatusLabel(BidProgressStatus.PLACED),
    );
  });
});

async function placeBid(): Promise<void> {
  const bids = await openDialog(panelSection(copy.bid.lotTitle), copy.bid.record);
  await savedAsPlaced(bids);
  fireEvent.click(
    within(await within(bids).findByRole('group')).getByRole('button', { name: copy.bid.confirm }),
  );
  await dialogClosed();
  await screen.findByRole('button', { name: bidProgressStatusLabel(BidProgressStatus.OUTBID) });
}

test('changes the progress status of a placed bid and removes it', async () => {
  await openReferenceLot();
  await placeBid();
  fireEvent.click(
    within(panelSection(copy.bid.lotTitle)).getByRole('button', {
      name: bidProgressStatusLabel(BidProgressStatus.OUTBID),
    }),
  );
  await waitFor(() => {
    expect(within(panelSection(copy.bid.lotTitle)).getByRole('listitem')).toHaveTextContent(
      bidProgressStatusLabel(BidProgressStatus.OUTBID),
    );
  });
  fireEvent.click(
    within(panelSection(copy.bid.lotTitle)).getByRole('button', { name: copy.action.remove }),
  );
  const removal = await screen.findByRole('alertdialog', { name: copy.bid.remove });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  expect(removal).toHaveTextContent(copy.bid.removeText);
  const confirmRemoval = within(removal).getByRole('button', { name: copy.action.confirm });
  await waitFor(() => {
    expect(confirmRemoval).toBeEnabled();
  });
  fireEvent.click(confirmRemoval);
  await waitFor(() => {
    expect(within(panelSection(copy.bid.lotTitle)).queryByRole('listitem')).toBeNull();
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('records a planned bid and moves the card by hand', async () => {
  await openNewLot();
  const bids = await openDialog(appHeader(), copy.bid.record);
  typeInto(within(bids).getByLabelText(moneyLabel(copy.bid.amount)), '85.000,00');
  fireEvent.click(within(bids).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(within(panelSection(copy.bid.lotTitle)).getByRole('listitem')).toHaveTextContent(
      `R$ 85.000,00 · ${bidProgressStatusLabel(BidProgressStatus.PLANNED)}`,
    );
  });
  const move = await openDialog(panelSection(copy.funnel.stage), moveLotsTitle(1));
  fireEvent.click(within(move).getByRole('button', { name: copy.action.save }));
  await expect(within(move).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['same-column']),
  );
  await chooseOption(within(move).getByLabelText(copy.funnel.stage), copy.funnel.laneAnalysis);
  fireEvent.click(within(move).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(partWithText(document.body, 'pill', copy.funnel.laneAnalysis)).toBeVisible();
  });
});

test('votes on the group ceiling and shows it frozen once everyone approves', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [, secondPerson, thirdPerson] = people;
  const second = required(secondPerson);
  const third = required(thirdPerson);
  await castVote(ports, second, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.SET_CEILING,
  });
  await castVote(ports, third, opportunity.id, {
    choice: VoteChoice.FOR,
    subject: DecisionSubject.SET_CEILING,
  });
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}`);
  await screen.findByRole('heading', { level: 1 });
  const ceilingText = formatMoney(CEILING_IN_CENTS);
  const ceilingVote = await screen.findByRole(
    'group',
    { name: ceilingVoteText(ceilingText) },
    { timeout: 3000 },
  );
  const votingPanel = panelSection(screenCopy.decision.voting);
  expect(votingPanel).toHaveTextContent(asShown(ceilingProposalText(ceilingText)));
  fireEvent.click(within(ceilingVote).getByRole('button', { name: screenCopy.decision.voteFor }));
  await expect(
    within(votingPanel).findByText(
      withAnyShortDate((date) => asShown(approvedCeilingText(ceilingText, date))),
    ),
  ).resolves.toBeVisible();
});

async function savedAsPlaced(bids: HTMLElement): Promise<void> {
  await chooseOption(
    within(bids).getByLabelText(copy.bid.progressStatus),
    bidProgressStatusLabel(BidProgressStatus.PLACED),
  );
  fireEvent.click(within(bids).getByRole('button', { name: copy.action.save }));
}
