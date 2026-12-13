import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { castVote } from '#source/application/votes';
import { copy, problemTexts } from '#source/client/copy';
import { dialogSearch } from '#source/client/dialog-routing';
import { AdminAction } from '#source/client/features/members/admin-action';
import { formatMoney } from '#source/client/format';
import { decisionRuleLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  adminLinkText,
  bouncedInvitationText,
  cancelInvitationText,
  decisionOutcomeText,
  decisionRuleText,
  groupDecisionTitle,
  groupSummaryText,
  invitationSentText,
  inviteDescription,
  pendingInvitationsTitle,
  removeMemberText,
  voteNamesText,
} from '#source/client/texts/sentences';
import {
  DecisionOutcome,
  DecisionRule,
  DecisionSubject,
  VoteChoice,
} from '#source/domain/decision';
import { InvitationDeliveryStatus } from '#source/domain/invitation';
import { markupProblems } from '#tests/client/clean-markup';
import {
  dialogClosed,
  openAlertDialog,
  openDialog,
  startingWith,
  withAnyShortDate,
} from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { panelSection } from '#tests/client/sections';
import { workerGroup } from '#tests/client/worker-lots';
import { apiClient, joinGroup, newGroupPath } from '#tests/support/api-client';
import { referenceDeal } from '#tests/support/deal-setup';
import { exampleGroupName, sampleGroupName } from '#tests/support/fake';
import { testPorts } from '#tests/support/ports';

const ADMIN_NAMES = 'owner, partner';
const BOUNCED_EMAIL = 'claudio@example.test';
const CEILING_IN_CENTS = 5_642_589;
const OWNER_NAME = 'owner';
const PAIR_COUNT = 2;
const PARTNER_EMAIL = 'partner@example.test';
const PENDING_TITLE = startingWith(screenCopy.invitation.pendingTitle);
const TRIO_COUNT = 3;
const VOTER_NAMES = ['first', 'second', 'third'] as const;

async function openMembers(): Promise<string> {
  const { groupId } = await workerGroup();
  openApplication(`/groups/${groupId}/settings`);
  await screen.findByRole('heading', { level: 1, name: sampleGroupName });
  return groupId;
}

test('invites a person, shows the invitation as pending, and cancels it', async () => {
  const groupId = await openMembers();
  const members = panelSection(screenCopy.member.partners);
  expect(members).toHaveTextContent('owner@example.test');
  expect(window.location.pathname).toBe(`/groups/${groupId}/settings`);
  expect(screen.queryByRole('heading', { name: PENDING_TITLE })).toBeNull();
  const invite = await openDialog(document.body, screenCopy.invitation.byEmail);
  expect(within(invite).getByText(inviteDescription(sampleGroupName))).toBeVisible();
  expect(within(invite).getByText(screenCopy.invitation.hint)).toBeVisible();
  const email = within(invite).getByLabelText(copy.account.email);
  expect(email).toHaveAttribute('placeholder', copy.account.emailPlaceholder);
  fireEvent.input(email, { target: { value: 'nobody' } });
  fireEvent.submit(email.closest('form') ?? invite);
  await expect(within(invite).findByRole('alert')).resolves.toHaveTextContent(
    problemTexts.email ?? '',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(email, { target: { value: 'partner@example.test' } });
  fireEvent.click(within(invite).getByRole('button', { name: screenCopy.invitation.send }));
  await dialogClosed();
  const toast = await screen.findByText(screenCopy.invitation.sent);
  fireEvent.click(toast.closest('.toast')?.querySelector('.toast-close') ?? toast);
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
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  const again = await openDialog(document.body, screenCopy.invitation.byEmail);
  fireEvent.input(within(again).getByLabelText(copy.account.email), {
    target: { value: 'partner@example.test' },
  });
  fireEvent.click(within(again).getByRole('button', { name: screenCopy.invitation.send }));
  await expect(within(again).findByRole('alert')).resolves.toHaveTextContent(
    problemTexts['already-invited'] ?? '',
  );
  fireEvent.click(within(again).getByRole('button', { name: copy.action.cancel }));
  const discard = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  fireEvent.click(within(discard).getByRole('button', { name: copy.action.confirm }));
  await dialogClosed();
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

test('says no invitation went out when the request to invite fails', async () => {
  await openMembers();
  const served = globalThis.fetch;
  vi.stubGlobal('fetch', async (input: string, options: RequestInit = {}) =>
    options.method === 'POST' && input.endsWith('/invitations')
      ? Promise.reject(new TypeError('offline'))
      : served(input, options),
  );
  const invite = await openDialog(document.body, screenCopy.invitation.byEmail);
  fireEvent.input(within(invite).getByLabelText(copy.account.email), {
    target: { value: 'partner@example.test' },
  });
  fireEvent.click(within(invite).getByRole('button', { name: screenCopy.invitation.send }));
  await expect(within(invite).findByRole('alert')).resolves.toHaveTextContent(
    problemTexts['invitation-failed'] ?? '',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  expect(screen.queryByRole('heading', { name: PENDING_TITLE })).toBeNull();
});

test('lets the admin rename the group and shows the admin in the summary', async () => {
  await openMembers();
  expect(screen.getByText(groupSummaryText(1, OWNER_NAME))).toBeVisible();
  const edit = await openDialog(document.body, copy.group.edit);
  expect(within(edit).getByText(copy.group.editNote)).toBeVisible();
  const name = within(edit).getByLabelText(copy.group.nameLabel);
  expect(name).toHaveValue(sampleGroupName);
  expect(within(edit).getByText(copy.group.nameHint)).toBeVisible();
  fireEvent.input(name, { target: { value: ' ' } });
  fireEvent.submit(name.closest('form') ?? edit);
  await expect(within(edit).findByRole('alert')).resolves.toHaveTextContent(
    problemTexts['group-name'] ?? '',
  );
  fireEvent.input(name, { target: { value: exampleGroupName } });
  fireEvent.click(within(edit).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await expect(
    screen.findByRole('heading', { level: 1, name: exampleGroupName }),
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
    screen.findByRole('heading', { level: 1, name: sampleGroupName }),
  ).resolves.toBeVisible();
  expect(screen.getByText(groupSummaryText(PAIR_COUNT, OWNER_NAME))).toBeVisible();
  expect(screen.queryByRole('button', { name: copy.group.edit })).toBeNull();
  const refused = await apiClient(worker.ports, PARTNER_EMAIL).post(`${groupPath}/name`, {
    name: 'Outro nome',
  });
  await expect(refused.json()).resolves.toEqual({ problems: ['admin-only'] });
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
  const partnerRow = within(members).getByText(PARTNER_EMAIL).closest('tr') ?? members;
  fireEvent.click(within(partnerRow).getByRole('button', { name: screenCopy.member.makeAdmin }));
  await expect(screen.findByText(groupSummaryText(TRIO_COUNT, ADMIN_NAMES))).resolves.toBeVisible();
  const thirdRow = within(panelSection(screenCopy.member.partners))
    .getByText('third@example.test')
    .closest('tr');
  const confirm = await openAlertDialog(
    thirdRow ?? document.body,
    copy.action.remove,
    screenCopy.member.remove,
  );
  expect(within(confirm).getByText(removeMemberText('third'))).toBeVisible();
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(groupSummaryText(PAIR_COUNT, ADMIN_NAMES))).resolves.toBeVisible();
  const ownerRow = within(panelSection(screenCopy.member.partners))
    .getByText('owner@example.test')
    .closest('tr');
  fireEvent.click(
    within(ownerRow ?? document.body).getByRole('button', { name: screenCopy.member.makePartner }),
  );
  await expect(screen.findByText(screenCopy.member.roleNowPartner)).resolves.toBeVisible();
  expect(screen.queryByRole('button', { name: copy.group.edit })).toBeNull();
  expect(screen.queryByRole('button', { name: screenCopy.invitation.byEmail })).toBeNull();
  expect(screen.queryByRole('button', { name: screenCopy.member.makePartner })).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('opens the admin action of a link and tells a partner the link is for admins', async () => {
  const worker = serveLocalWorker(undefined, PARTNER_EMAIL);
  const groupPath = await newGroupPath(apiClient(worker.ports));
  await joinGroup(worker.ports, groupPath, PARTNER_EMAIL);
  const settingsPath = `${groupPath.replace('/api', '')}/settings`;
  openApplication(`${settingsPath}${dialogSearch(AdminAction.ASSUMPTIONS)}`);
  await expect(screen.findByText(screenCopy.member.adminLinkTitle)).resolves.toBeVisible();
  expect(screen.getByText(adminLinkText(OWNER_NAME))).toBeVisible();
  expect(screen.queryByRole('button', { name: screenCopy.assumption.edit })).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('opens the invitation form for an admin who follows an invite link', async () => {
  const { groupPath } = await workerGroup();
  openApplication(`${groupPath.replace('/api', '')}/settings${dialogSearch(AdminAction.INVITE)}`);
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
    notifier: { ...ports.notifier, sendInvitation: async () => delivery },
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
    await castVote(ports, person, opportunity.id, DecisionSubject.SET_CEILING, VoteChoice.FOR);
  }
  serveLocalWorker(ports, 'first@example.test');
  openApplication(`/groups/${opportunity.groupId}/settings`);
  const decisions = await screen.findByText(screenCopy.decision.note);
  const panel = decisions.closest('section') ?? document.body;
  expect(
    within(panel).getByRole('link', {
      name: startingWith(
        groupDecisionTitle(DecisionSubject.SET_CEILING, '', formatMoney(CEILING_IN_CENTS)),
      ),
    }),
  ).toHaveAttribute('href', `/opportunities/${opportunity.id}`);
  expect(panel).toHaveTextContent(decisionRuleText(decisionRuleLabel(DecisionRule.EVERYONE)));
  expect(panel).toHaveTextContent(voteNamesText(VOTER_NAMES, [], []));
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
