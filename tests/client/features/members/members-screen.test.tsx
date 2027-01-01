import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { castVote } from '#source/application/votes';
import { copy } from '#source/client/copy';
import { dialogSearch } from '#source/client/dialog-routing';
import { AdminAction } from '#source/client/features/members/admin-action';
import { formatMoney } from '#source/client/format';
import {
  decisionOutcomeText,
  decisionRuleText,
  groupDecisionTitle,
  voteNamesText,
} from '#source/client/texts/decision-texts';
import { decisionRuleLabel } from '#source/client/texts/group-labels';
import {
  adminLinkText,
  bouncedInvitationText,
  cancelInvitationText,
  groupSummaryText,
  invitationSentText,
  inviteDescription,
  pendingInvitationsTitle,
  removeMemberText,
} from '#source/client/texts/group-texts';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { HttpMethod } from '#source/contract/endpoints';
import {
  DecisionOutcome,
  DecisionRule,
  DecisionSubject,
  VoteChoice,
} from '#source/domain/decision';
import { InvitationDeliveryStatus } from '#source/domain/invitation';
import { answerCalls } from '#tests/client/answer-calls';
import { markupProblems } from '#tests/client/clean-markup';
import {
  dialogClosed,
  openAlertDialog,
  openDialog,
  startingWith,
  typeInto,
  withAnyShortDate,
} from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { formAround, partAround, roleAround } from '#tests/client/parts';
import { panelSection } from '#tests/client/sections';
import { workerGroup } from '#tests/client/worker-lots';
import { apiClient, joinGroup, newGroupPath } from '#tests/support/api-client';
import { FIRST_EMAIL, referenceDeal } from '#tests/support/deal-setup';
import { EXAMPLE_GROUP_NAME, SAMPLE_GROUP_NAME } from '#tests/support/fake';
import { testPorts } from '#tests/support/ports';
import { required } from '#tests/support/required';

const ADMIN_NAMES = 'owner, partner';
const BOUNCED_EMAIL = 'claudio@example.test';
const CEILING_IN_CENTS = 5_642_589;
const OWNER_NAME = 'owner';
const PAIR_COUNT = 2;
const PARTNER_EMAIL = 'partner@example.test';
const PENDING_TITLE = startingWith(screenCopy.invitation.pendingTitle);
const TRIO_COUNT = 3;
const voterNames = ['first', 'second', 'third'] as const;

async function openMembers(): Promise<string> {
  const { groupId } = await workerGroup();
  openApplication(`/groups/${groupId}/settings`);
  await screen.findByRole('heading', { level: 1, name: SAMPLE_GROUP_NAME });
  return groupId;
}

test('invites a person, shows the invitation as pending, and cancels it', async () => {
  const groupId = await openMembers();
  const members = panelSection(screenCopy.member.partners);
  expect(members).toHaveTextContent('owner@example.test');
  expect(location.pathname).toBe(`/groups/${groupId}/settings`);
  expect(screen.queryByRole('heading', { name: PENDING_TITLE })).toBeNull();
  const invite = await openDialog(document.body, screenCopy.invitation.byEmail);
  expect(within(invite).getByText(inviteDescription(SAMPLE_GROUP_NAME))).toBeVisible();
  expect(within(invite).getByText(screenCopy.invitation.hint)).toBeVisible();
  const email = within(invite).getByLabelText(copy.account.email);
  expect(email).toHaveAttribute('placeholder', copy.account.emailPlaceholder);
  typeInto(email, 'nobody');
  fireEvent.submit(formAround(email));
  await expect(within(invite).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts.email),
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  typeInto(email, 'partner@example.test');
  fireEvent.click(within(invite).getByRole('button', { name: screenCopy.invitation.send }));
  await dialogClosed();
  const toast = await screen.findByText(screenCopy.invitation.sent);
  fireEvent.click(within(partAround(toast, 'toast')).getByTestId('toast-close'));
  const pending = panelSection(pendingInvitationsTitle(1));
  expect(pending).toHaveTextContent('partner@example.test');
  expect(pending).toHaveTextContent(withAnyShortDate(invitationSentText));
  expect(panelSection(screenCopy.member.partners)).not.toHaveTextContent('partner@example.test');
  expect(
    within(panelSection(screenCopy.member.partners)).getByText(screenCopy.member.adminRole),
  ).not.toHaveAttribute('data-example');
  expect(panelSection(copy.funnel.pilotMetrics)).toHaveTextContent(
    screenCopy.verdict.calculationPending,
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  await refusedAsInvited('partner@example.test');
  const confirm = await openAlertDialog(
    pending,
    screenCopy.invitation.cancel,
    screenCopy.invitation.cancel,
  );
  expect(within(confirm).getByText(cancelInvitationText('partner@example.test'))).toBeVisible();
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await waitFor(() => {
    expect(screen.queryByRole('heading', { name: PENDING_TITLE })).toBeNull();
  });
});

async function refusedAsInvited(address: string): Promise<void> {
  const again = await openDialog(document.body, screenCopy.invitation.byEmail);
  typeInto(within(again).getByLabelText(copy.account.email), address);
  fireEvent.click(within(again).getByRole('button', { name: screenCopy.invitation.send }));
  await expect(within(again).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['already-invited']),
  );
  fireEvent.click(within(again).getByRole('button', { name: copy.action.cancel }));
  const discard = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  fireEvent.click(within(discard).getByRole('button', { name: copy.action.confirm }));
  await dialogClosed();
}

test('says no invitation went out when the request to invite fails', async () => {
  await openMembers();
  answerCalls({ method: HttpMethod.POST, path: '/invitations' }, () =>
    Promise.reject(new TypeError('Offline.')),
  );
  const invite = await openDialog(document.body, screenCopy.invitation.byEmail);
  typeInto(within(invite).getByLabelText(copy.account.email), 'partner@example.test');
  fireEvent.click(within(invite).getByRole('button', { name: screenCopy.invitation.send }));
  await expect(within(invite).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['invitation-failed']),
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  expect(screen.queryByRole('heading', { name: PENDING_TITLE })).toBeNull();
});

test('lets the admin rename the group and shows the admin in the summary', async () => {
  await openMembers();
  expect(screen.getByText(groupSummaryText(1, OWNER_NAME))).toBeVisible();
  const edit = await openDialog(document.body, copy.group.edit);
  expect(within(edit).getByText(copy.group.editNote)).toBeVisible();
  const name = within(edit).getByLabelText(copy.group.nameLabel);
  expect(name).toHaveValue(SAMPLE_GROUP_NAME);
  expect(within(edit).getByText(copy.group.nameHint)).toBeVisible();
  typeInto(name, ' ');
  fireEvent.submit(formAround(name));
  await expect(within(edit).findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['group-name']),
  );
  typeInto(name, EXAMPLE_GROUP_NAME);
  fireEvent.click(within(edit).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await expect(
    screen.findByRole('heading', { level: 1, name: EXAMPLE_GROUP_NAME }),
  ).resolves.toBeVisible();
  await expect(screen.findByText(copy.group.renamed)).resolves.toBeVisible();
});

test('shows a partner the group without the way to edit it', async () => {
  const worker = serveLocalWorker(undefined, PARTNER_EMAIL);
  const owner = apiClient(worker.ports);
  const groupPath = await newGroupPath(owner);
  await joinGroup(worker.ports, groupPath, PARTNER_EMAIL);
  openApplication(`${groupPath.replace('/api', '')}/settings`);
  await expect(
    screen.findByRole('heading', { level: 1, name: SAMPLE_GROUP_NAME }),
  ).resolves.toBeVisible();
  expect(screen.getByText(groupSummaryText(PAIR_COUNT, OWNER_NAME))).toBeVisible();
  expect(screen.queryByRole('button', { name: copy.group.edit })).toBeNull();
});

test('lets the admin pass the role on, step down, and remove a member', async () => {
  const worker = serveLocalWorker();
  const owner = apiClient(worker.ports);
  const groupPath = await newGroupPath(owner);
  await joinGroup(worker.ports, groupPath, PARTNER_EMAIL);
  await joinGroup(worker.ports, groupPath, 'third@example.test');
  openApplication(`${groupPath.replace('/api', '')}/settings`);
  await expect(screen.findByText(groupSummaryText(TRIO_COUNT, OWNER_NAME))).resolves.toBeVisible();
  const members = panelSection(screenCopy.member.partners);
  const partnerRow = roleAround(within(members).getByText(PARTNER_EMAIL), 'row');
  fireEvent.click(within(partnerRow).getByRole('button', { name: screenCopy.member.makeAdmin }));
  await expect(screen.findByText(groupSummaryText(TRIO_COUNT, ADMIN_NAMES))).resolves.toBeVisible();
  const thirdRow = roleAround(
    within(panelSection(screenCopy.member.partners)).getByText('third@example.test'),
    'row',
  );
  const confirm = await openAlertDialog(thirdRow, copy.action.remove, screenCopy.member.remove);
  expect(within(confirm).getByText(removeMemberText('third'))).toBeVisible();
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(groupSummaryText(PAIR_COUNT, ADMIN_NAMES))).resolves.toBeVisible();
  const ownerRow = roleAround(
    within(panelSection(screenCopy.member.partners)).getByText('owner@example.test'),
    'row',
  );
  fireEvent.click(within(ownerRow).getByRole('button', { name: screenCopy.member.makePartner }));
  await expect(screen.findByText(screenCopy.member.roleNowPartner)).resolves.toBeVisible();
  expect(screen.queryByRole('button', { name: copy.group.edit })).toBeNull();
  expect(screen.queryByRole('button', { name: screenCopy.invitation.byEmail })).toBeNull();
  expect(screen.queryByRole('button', { name: screenCopy.member.makePartner })).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('opens the admin action of a link and tells a partner the link is for admins', async () => {
  const worker = serveLocalWorker(undefined, PARTNER_EMAIL);
  const groupPath = await newGroupPath(apiClient(worker.ports));
  await joinGroup(worker.ports, groupPath, PARTNER_EMAIL);
  const settingsPath = `${groupPath.replace('/api', '')}/settings`;
  openApplication(`${settingsPath}${dialogSearch(AdminAction.ASSUMPTIONS)}`);
  await waitFor(() => {
    expect(screen.getByText(screenCopy.member.adminLinkTitle)).toBeVisible();
  });
  expect(screen.getByText(adminLinkText(OWNER_NAME))).toBeVisible();
  expect(screen.queryByRole('button', { name: screenCopy.assumption.edit })).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('opens the invitation form for an admin who follows an invite link', async () => {
  const { groupId } = await workerGroup();
  openApplication(`/groups/${groupId}/settings${dialogSearch(AdminAction.INVITE)}`);
  await expect(
    screen.findByRole('dialog', { name: screenCopy.invitation.byEmail }),
  ).resolves.toBeVisible();
  expect(screen.queryByText(screenCopy.member.adminLinkTitle)).toBeNull();
});

test('warns when the invitation e-mail came back and sends it again', async () => {
  const ports = testPorts();
  let delivery = InvitationDeliveryStatus.FAILED;
  const worker = serveLocalWorker({
    ...ports,
    notifier: { ...ports.notifier, sendInvitation: () => Promise.resolve(delivery) },
  });
  const owner = apiClient(worker.ports);
  const groupPath = await newGroupPath(owner);
  await owner.post(`${groupPath}/invitations`, { email: BOUNCED_EMAIL });
  openApplication(`${groupPath.replace('/api', '')}/settings`);
  await expect(screen.findByText(bouncedInvitationText(BOUNCED_EMAIL))).resolves.toBeVisible();
  delivery = InvitationDeliveryStatus.DELIVERED;
  fireEvent.click(screen.getByRole('button', { name: screenCopy.invitation.resend }));
  await waitFor(() => {
    expect(screen.queryByText(bouncedInvitationText(BOUNCED_EMAIL))).toBeNull();
  });
  expect(panelSection(pendingInvitationsTitle(1))).toHaveTextContent(BOUNCED_EMAIL);
});

test('lists the decisions of the group with their rule, votes, and outcome', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  for (const person of people) {
    await castVote(ports, person, opportunity.id, {
      choice: VoteChoice.FOR,
      subject: DecisionSubject.SET_CEILING,
    });
  }
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/groups/${opportunity.groupId}/settings`);
  const decisions = await screen.findByText(screenCopy.decision.note);
  const panel = roleAround(decisions, 'region');
  const ceilingText = formatMoney(CEILING_IN_CENTS);
  const ceilingTitle = groupDecisionTitle(DecisionSubject.SET_CEILING, '', ceilingText);
  expect(within(panel).getByRole('link', { name: startingWith(ceilingTitle) })).toHaveAttribute(
    'href',
    `/opportunities/${opportunity.id}`,
  );
  expect(panel).toHaveTextContent(decisionRuleText(decisionRuleLabel(DecisionRule.EVERYONE)));
  expect(panel).toHaveTextContent(voteNamesText(voterNames, [], []));
  expect(panel).toHaveTextContent(
    withAnyShortDate((date) =>
      decisionOutcomeText(DecisionOutcome.APPROVED, DecisionSubject.SET_CEILING, date, []),
    ),
  );
});

test('says when the group has not voted on anything yet', async () => {
  await openMembers();
  expect(screen.getByText(screenCopy.decision.empty)).toBeVisible();
});
