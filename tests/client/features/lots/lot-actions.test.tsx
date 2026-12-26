import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Ports } from '#source/application/ports';
import { copy } from '#source/client/copy';
import { lotStatusLabel } from '#source/client/texts/group-labels';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  archiveTitle,
  archivedDoneText,
  moveLotsTitle,
  restoredDoneText,
  selectLotText,
  selectedLotsText,
} from '#source/client/texts/selection-texts';
import { archivedLineText, archivedLotText } from '#source/client/texts/sentences';
import { HttpMethod } from '#source/contract/endpoints';
import { FunnelColumn } from '#source/domain/funnel';
import { LotStatus } from '#source/domain/lot-status';
import { answerCalls } from '#tests/client/answer-calls';
import { markupProblems } from '#tests/client/clean-markup';
import { shownToast, toggleOptions, withAnyShortDate } from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import {
  LOT_COUNT,
  apartmentTitle,
  groupWithThreeLots,
  lotCheck,
  moveChosen,
  pressLotMenu,
  selectingThreeLots,
  selectionBar,
  shownLotCheck,
  shownMoveDialog,
  startSelecting,
  streets,
} from '#tests/client/lot-choice';
import { required } from '#tests/support/required';

const CHOSEN_PAIR_COUNT = 2;
const ARCHIVED_COUNT = 2;
const BOTH_STATUS_COUNT = 2;
const ROWS_LEFT_COUNT = 2;
const OWNER_NAME = 'owner';
async function archivedDirectly(archived: DirectArchive): Promise<string> {
  const opportunities = await archived.ports.opportunities.forGroup(archived.groupId);
  const lot = opportunities.find((opportunity) => opportunity.lot.address === archived.street);
  await archived.ports.opportunities.changeArchive({
    activities: [],
    archive: { archivedAt: archived.archivedAt, archivedBy: lot?.createdBy ?? '' },
    opportunityIds: [lot?.id ?? ''],
    stamp: { at: archived.archivedAt, by: lot?.createdBy ?? '' },
  });
  return lot?.id ?? '';
}

async function archivePair(first: string, second: string): Promise<void> {
  fireEvent.click(lotCheck(first));
  fireEvent.click(lotCheck(second));
  fireEvent.click(
    within(selectionBar()).getByRole('button', { name: archiveTitle(ARCHIVED_COUNT) }),
  );
  const confirmation = await screen.findByRole('alertdialog', {
    name: archiveTitle(ARCHIVED_COUNT),
  });
  fireEvent.click(within(confirmation).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(archivedDoneText(ARCHIVED_COUNT))).resolves.toBeVisible();
  await waitFor(() => {
    expect(screen.queryAllByRole('row')).toHaveLength(ROWS_LEFT_COUNT);
  });
}

function checkMixedChoice(archived: string, active: string): void {
  fireEvent.click(lotCheck(archived));
  expect(within(selectionBar()).queryByRole('button', { name: archiveTitle(1) })).toBeNull();
  expect(within(selectionBar()).queryByRole('button', { name: moveLotsTitle(1) })).toBeNull();
  fireEvent.click(lotCheck(active));
  for (const name of [archiveTitle(CHOSEN_PAIR_COUNT), moveLotsTitle(CHOSEN_PAIR_COUNT)]) {
    expect(within(selectionBar()).getByRole('button', { name })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  }
  expect(within(selectionBar()).queryByRole('button', { name: copy.action.restore })).toBeNull();
}

async function restoreShown(): Promise<void> {
  await startSelecting();
  await toggleOptions(statusChip(), [lotStatusLabel(LotStatus.ACTIVE)]);
  await waitFor(() => {
    expect(location.search).toBe('?status=archived');
  });
  await waitFor(() => {
    expect(screen.queryAllByRole('row')).toHaveLength(ROWS_LEFT_COUNT + 1);
  });
  expect(within(selectionBar()).getByRole('button', { name: copy.action.restore })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  fireEvent.click(await screen.findByRole('checkbox', { name: copy.lot.selectShown }));
  for (const name of [archiveTitle(ARCHIVED_COUNT), moveLotsTitle(ARCHIVED_COUNT)]) {
    expect(within(selectionBar()).queryByRole('button', { name })).toBeNull();
  }
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.action.restore }));
  await expect(screen.findByText(restoredDoneText(ARCHIVED_COUNT))).resolves.toBeVisible();
}

test('archives the chosen lots, shows them with the status filter, and restores them', async () => {
  const { groupId, ports } = await selectingThreeLots();
  const [first = '', second = '', third = ''] = streets;
  fireEvent.click(await screen.findByRole('checkbox', { name: copy.lot.selectShown }));
  expect(screen.getByText(selectedLotsText(LOT_COUNT))).toBeVisible();
  fireEvent.click(lotCheck(third));
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.action.clearSelection }));
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
  await archivePair(first, second);
  await startSelecting();
  const firstTitle = apartmentTitle(first);
  expect(screen.queryByRole('checkbox', { name: selectLotText(firstTitle) })).toBeNull();
  expect(lotCheck(third)).toBeVisible();
  expect(statusChip().textContent).toBe(copy.common.status);
  await toggleOptions(statusChip(), [lotStatusLabel(LotStatus.ARCHIVED)]);
  await waitFor(() => {
    expect(location.search).toBe('?status=active&status=archived');
  });
  expect(statusChip().textContent).toBe(`${copy.common.status}${String(BOTH_STATUS_COUNT)}`);
  await waitFor(() => {
    expect(screen.getAllByText(copy.lot.archivedBadge)).toHaveLength(ARCHIVED_COUNT);
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  checkMixedChoice(first, third);
  fireEvent.click(screen.getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(
      screen.getAllByText(withAnyShortDate((date) => archivedLineText(date, OWNER_NAME))),
    ).toHaveLength(ARCHIVED_COUNT);
  });
  await restoreShown();
  const opportunities = await ports.opportunities.forGroup(groupId);
  expect(opportunities.map((opportunity) => opportunity.archive)).toStrictEqual([null, null, null]);
});

test('shows a restore that fails in a toast and not in the dialog of another lot', async () => {
  const { groupId, ports } = await groupWithThreeLots();
  const [first = '', second = ''] = streets;
  await archivedDirectly({ archivedAt: '2026-12-11T07:00:00.000Z', groupId, ports, street: first });
  const answer = Promise.withResolvers<Response>();
  answerCalls({ method: HttpMethod.POST, path: '/restore' }, () => answer.promise);
  openApplication(`/groups/${groupId}?status=active&status=archived`);
  await pressLotMenu(first, copy.action.restore);
  await pressLotMenu(second, moveLotsTitle(1));
  const dialog = await shownMoveDialog();
  answer.resolve(Response.json({ problems: ['archived'] }, { status: 400 }));
  await expect(shownToast()).resolves.toHaveTextContent(required(problemTexts.archived));
  expect(within(dialog).queryByText(required(problemTexts.archived))).toBeNull();
  expect(dialog).toBeVisible();
});

test('opens the old address of the archived lots as the list with the archived filter', async () => {
  const { groupId } = await groupWithThreeLots();
  openApplication(`/groups/${groupId}/archived`);
  await waitFor(() => {
    expect(location.pathname).toBe(`/groups/${groupId}`);
  });
  expect(location.search).toBe('?status=archived');
  await expect(screen.findByText(screenCopy.filter.empty)).resolves.toBeVisible();
});

function statusChip(): HTMLElement {
  return screen.getByRole('combobox', { name: copy.common.status });
}

test('shows the problem when the lots cannot be archived', async () => {
  const { groupId, ports } = await selectingThreeLots();
  const [first = ''] = streets;
  fireEvent.click(await shownLotCheck(first));
  await archivedDirectly({ archivedAt: '2026-12-11T07:00:00.000Z', groupId, ports, street: first });
  await moveChosen(1, FunnelColumn.DILIGENCE);
  await expect(screen.findByText(required(problemTexts.archived))).resolves.toBeVisible();
});

test('marks an archived lot on its page and restores it from there', async () => {
  const { groupId, ports } = await groupWithThreeLots();
  const [first = ''] = streets;
  const lotId = await archivedDirectly({
    archivedAt: '2026-12-10T15:00:00.000Z',
    groupId,
    ports,
    street: first,
  });
  openApplication(`/opportunities/${lotId}`);
  await expect(screen.findByText(archivedLotText('10/12'))).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: copy.action.restore }));
  await waitFor(() => {
    expect(screen.queryByText(withAnyShortDate(archivedLotText))).toBeNull();
  });
  await expect(ports.opportunities.find(lotId)).resolves.toMatchObject({ archive: null });
});

type DirectArchive = { archivedAt: string; groupId: string; ports: Ports; street: string };
