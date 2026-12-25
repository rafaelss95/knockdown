import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { Ports } from '#source/application/ports';
import { copy, problemText, problemTexts } from '#source/client/copy';
import {
  funnelColumnLabel,
  lotActionsLabel,
  lotStatusLabel,
} from '#source/client/texts/group-labels';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  archivedDoneText,
  archivedLineText,
  archivedLotText,
  archiveTitle,
  movedLotsText,
  moveLotsTitle,
  restoredDoneText,
  selectedLotsText,
  selectLotText,
} from '#source/client/texts/sentences';
import { FunnelColumn } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { LotStatus } from '#source/domain/lot-status';
import { markupProblems } from '#tests/client/clean-markup';
import {
  anyOf,
  chooseOption,
  dialogClosed,
  loadedDialog,
  shownToast,
  shownTooltip,
  startingWith,
  toggleOptions,
  typeInto,
  withAnyShortDate,
} from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { smallScreen } from '#tests/client/small-screen';
import { workerGroupWithLots } from '#tests/client/worker-lots';
import { fakeAddresses, fakeSource } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

const CHOSEN_PAIR_COUNT = 2;
const ARCHIVED_COUNT = 2;
const BOTH_STATUS_COUNT = 2;
const CHOSEN_COUNT = 2;
const ROWS_LEFT_COUNT = 2;
const LOT_COUNT = 3;
const OWNER_NAME = 'owner';
const SELECTION_PATTERN = anyOf(
  Array.from({ length: LOT_COUNT + 1 }, (_, count) => selectedLotsText(count)),
);
const streets = fakeAddresses(LOT_COUNT);

async function groupWithThreeLots(): Promise<GroupSetup> {
  const lots = streets.map((address, index) =>
    sampleLot({ address, sourceIdentifier: identifierAt(index) }),
  );
  const { groupId, worker } = await workerGroupWithLots(lots);
  return { groupId, ports: worker.ports };
}

function identifierAt(index: number): string {
  return `30000000000${String(index)}`;
}

async function startSelecting(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: copy.action.select }));
}

async function selectingThreeLots(): Promise<GroupSetup> {
  const setup = await groupWithThreeLots();
  openApplication(`/groups/${setup.groupId}`);
  await startSelecting();
  return setup;
}

async function shownLotCheck(street: string): Promise<HTMLElement> {
  return screen.findByRole('checkbox', { name: selectLotText(apartmentTitle(street)) });
}

async function moveChosen(chosenCount: number, column: FunnelColumn): Promise<HTMLElement> {
  fireEvent.click(within(selectionBar()).getByRole('button', { name: moveLotsTitle(chosenCount) }));
  const dialog = await shownMoveDialog(chosenCount);
  await chooseOption(within(dialog).getByLabelText(copy.funnel.stage), funnelColumnLabel(column));
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  return dialog;
}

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

async function pressLotMenu(street: string, action: string): Promise<HTMLElement> {
  const menu = await screen.findByRole('button', { name: lotActionsLabel(apartmentTitle(street)) });
  menu.focus();
  fireEvent.click(menu);
  fireEvent.click(await screen.findByRole('menuitem', { name: action }));
  return menu;
}

async function shownMoveDialog(chosenCount = 1): Promise<HTMLElement> {
  return loadedDialog(await screen.findByRole('dialog', { name: moveLotsTitle(chosenCount) }));
}

function lotCheck(street: string): HTMLElement {
  return screen.getByRole('checkbox', { name: selectLotText(apartmentTitle(street)) });
}

async function columnOf(ports: Ports, groupId: string, street: string): Promise<string> {
  const opportunities = await ports.opportunities.forGroup(groupId);
  return (
    opportunities.find((opportunity) => opportunity.lot.address === street)?.funnelColumn ?? ''
  );
}

function selectionBar(): HTMLElement {
  return screen.getByText(SELECTION_PATTERN).closest('[data-look="floating"]') ?? document.body;
}

test('moves the chosen lots to a column and asks why before a move that goes back', async () => {
  const { groupId, ports } = await selectingThreeLots();
  const [first = '', second = '', third = ''] = streets;
  fireEvent.click(await shownLotCheck(first));
  fireEvent.click(lotCheck(second));
  expect(screen.getByText(selectedLotsText(CHOSEN_COUNT))).toBeVisible();
  expect(lotCheck(second).closest('tr')).toHaveAttribute('data-selected', 'true');
  expect(lotCheck(third).closest('tr')).not.toHaveAttribute('data-selected');
  expect(selectionBar().compareDocumentPosition(lotCheck(third))).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  await moveChosen(CHOSEN_PAIR_COUNT, FunnelColumn.DILIGENCE);
  await expect(
    screen.findByText(movedLotsText(FunnelColumn.DILIGENCE, CHOSEN_COUNT)),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(screen.queryByText(SELECTION_PATTERN)).toBeNull();
  });
  await expect(columnOf(ports, groupId, second)).resolves.toBe(FunnelColumn.DILIGENCE);
  await expect(columnOf(ports, groupId, third)).resolves.not.toBe(FunnelColumn.DILIGENCE);
  await startSelecting();
  fireEvent.click(lotCheck(third));
  await moveChosen(1, FunnelColumn.DILIGENCE);
  await expect(screen.findByText(movedLotsText(FunnelColumn.DILIGENCE, 1))).resolves.toBeVisible();
  await expect(columnOf(ports, groupId, third)).resolves.toBe(FunnelColumn.DILIGENCE);
  await startSelecting();
  fireEvent.click(lotCheck(second));
  fireEvent.click(lotCheck(third));
  await moveChosen(CHOSEN_PAIR_COUNT, FunnelColumn.DILIGENCE);
  await expect(
    screen.findByText(movedLotsText(FunnelColumn.DILIGENCE, 0, CHOSEN_PAIR_COUNT)),
  ).resolves.toBeVisible();
  await startSelecting();
  fireEvent.click(await shownLotCheck(first));
  const dialog = await moveChosen(1, FunnelColumn.DISCOVERED);
  await expect(within(dialog).findByText(problemText('reason-required'))).resolves.toBeVisible();
  await expect(columnOf(ports, groupId, first)).resolves.toBe(FunnelColumn.DILIGENCE);
  typeInto(within(dialog).getByLabelText(copy.common.reason), fakeSource());
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(movedLotsText(FunnelColumn.DISCOVERED, 1))).resolves.toBeVisible();
  await expect(columnOf(ports, groupId, first)).resolves.toBe(FunnelColumn.DISCOVERED);
});

test('archives the chosen lots, shows them with the status filter, and restores them', async () => {
  const { groupId, ports } = await selectingThreeLots();
  const [first = '', second = '', third = ''] = streets;
  fireEvent.click(await screen.findByRole('checkbox', { name: copy.lot.selectShown }));
  expect(screen.getByText(selectedLotsText(LOT_COUNT))).toBeVisible();
  fireEvent.click(lotCheck(third));
  fireEvent.click(within(selectionBar()).getByRole('button', { name: copy.action.clearSelection }));
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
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
  await startSelecting();
  expect(screen.queryByRole('checkbox', { name: selectLotText(apartmentTitle(first)) })).toBeNull();
  expect(lotCheck(third)).toBeVisible();
  expect(statusChip().textContent).toBe(copy.common.status);
  await toggleOptions(statusChip(), [lotStatusLabel(LotStatus.ARCHIVED)]);
  await waitFor(() => {
    expect(window.location.search).toBe('?status=active&status=archived');
  });
  expect(statusChip().textContent).toBe(`${copy.common.status}${String(BOTH_STATUS_COUNT)}`);
  await waitFor(() => {
    expect(screen.getAllByText(copy.lot.archivedBadge)).toHaveLength(ARCHIVED_COUNT);
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(lotCheck(first));
  expect(within(selectionBar()).queryByRole('button', { name: archiveTitle(1) })).toBeNull();
  expect(within(selectionBar()).queryByRole('button', { name: moveLotsTitle(1) })).toBeNull();
  fireEvent.click(lotCheck(third));
  for (const name of [archiveTitle(CHOSEN_PAIR_COUNT), moveLotsTitle(CHOSEN_PAIR_COUNT)]) {
    expect(within(selectionBar()).getByRole('button', { name })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  }
  expect(within(selectionBar()).queryByRole('button', { name: copy.action.restore })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(
      screen.getAllByText(withAnyShortDate((date) => archivedLineText(date, OWNER_NAME))),
    ).toHaveLength(ARCHIVED_COUNT);
  });
  await startSelecting();
  await toggleOptions(statusChip(), [lotStatusLabel(LotStatus.ACTIVE)]);
  await waitFor(() => {
    expect(window.location.search).toBe('?status=archived');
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
  const opportunities = await ports.opportunities.forGroup(groupId);
  expect(opportunities.map((opportunity) => opportunity.archive)).toEqual([null, null, null]);
});

test('opens the selection bar at once and blocks its actions until a lot is chosen', async () => {
  const { groupId } = await groupWithThreeLots();
  openApplication(`/groups/${groupId}`);
  await startSelecting();
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
  expect(screen.getByRole('button', { name: copy.action.cancel })).not.toHaveAttribute(
    'aria-pressed',
  );
  expect(
    within(selectionBar()).queryByRole('button', { name: copy.action.clearSelection }),
  ).toBeNull();
  for (const name of [archiveTitle(0), moveLotsTitle(0)]) {
    const blocked = within(selectionBar()).getByRole('button', { name });
    expect(blocked).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(blocked);
    await shownTooltip(blocked, copy.lot.chooseFirst);
  }
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(screen.queryByRole('menu')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(screen.queryByText(selectedLotsText(0))).toBeNull();
  });
});

test('keeps the move dialog of a lot in the address until it closes', async () => {
  const { groupId } = await groupWithThreeLots();
  const [, second = ''] = streets;
  openApplication(`/groups/${groupId}`);
  const menu = await pressLotMenu(second, moveLotsTitle(1));
  const dialog = await shownMoveDialog();
  expect(window.location.search).toBe('?dialog=move');
  fireEvent.keyDown(dialog, { key: 'Escape' });
  await dialogClosed();
  expect(window.location.search).toBe('');
  await waitFor(() => {
    expect(menu).toHaveFocus();
  });
});

test('acts on the lot whose menu opened the dialog and gives the focus back to that menu', async () => {
  const { groupId, ports } = await groupWithThreeLots();
  const [first = '', second = '', third = ''] = streets;
  openApplication(`/groups/${groupId}`);
  const firstMenu = await pressLotMenu(first, moveLotsTitle(1));
  const dialog = await shownMoveDialog();
  expect(within(dialog).getByRole('listitem')).toHaveTextContent(apartmentTitle(first));
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
  await waitFor(() => {
    expect(firstMenu).toHaveFocus();
  });
  const thirdMenu = await pressLotMenu(third, archiveTitle(1));
  const dropped = await screen.findByRole('alertdialog', { name: archiveTitle(1) });
  expect(within(dropped).getByRole('listitem')).toHaveTextContent(apartmentTitle(third));
  fireEvent.click(within(dropped).getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(thirdMenu).toHaveFocus();
  });
  await pressLotMenu(second, archiveTitle(1));
  const confirmed = await screen.findByRole('alertdialog', { name: archiveTitle(1) });
  expect(within(confirmed).getByRole('listitem')).toHaveTextContent(apartmentTitle(second));
  fireEvent.click(within(confirmed).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(archivedDoneText(1))).resolves.toBeVisible();
  const opportunities = await ports.opportunities.forGroup(groupId);
  const archived = opportunities.filter((opportunity) => opportunity.archive != null);
  expect(archived.map((opportunity) => opportunity.lot.address)).toEqual([second]);
});

test('closes the dialog of a lot when the person goes back to another list', async () => {
  const { groupId } = await groupWithThreeLots();
  const [first = '', second = ''] = streets;
  openApplication(`/groups/${groupId}`);
  await screen.findByRole('button', { name: lotActionsLabel(apartmentTitle(second)) });
  window.history.pushState(null, '', `/groups/${groupId}?search=${identifierAt(0)}`);
  window.dispatchEvent(new PopStateEvent('popstate'));
  await waitFor(() => {
    expect(
      screen.queryByRole('button', { name: lotActionsLabel(apartmentTitle(second)) }),
    ).toBeNull();
  });
  await pressLotMenu(first, moveLotsTitle(1));
  await shownMoveDialog();
  window.history.back();
  await screen.findByRole('button', { name: lotActionsLabel(apartmentTitle(second)) });
  await dialogClosed();
  expect(window.location.search).not.toContain('dialog');
});

test('shows a restore that fails in a toast and not in the dialog of another lot', async () => {
  const { groupId, ports } = await groupWithThreeLots();
  const [first = '', second = ''] = streets;
  await archivedDirectly({ archivedAt: '2026-12-11T07:00:00.000Z', groupId, ports, street: first });
  const workerFetch = globalThis.fetch;
  const answer = Promise.withResolvers<Response>();
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) =>
    input.endsWith('/restore') ? answer.promise : workerFetch(input, options),
  );
  openApplication(`/groups/${groupId}?status=active&status=archived`);
  await pressLotMenu(first, copy.action.restore);
  await pressLotMenu(second, moveLotsTitle(1));
  const dialog = await shownMoveDialog();
  answer.resolve(Response.json({ problems: ['archived'] }, { status: 400 }));
  await expect(shownToast()).resolves.toHaveTextContent(problemTexts.archived ?? '');
  expect(within(dialog).queryByText(problemTexts.archived ?? '')).toBeNull();
  expect(dialog).toBeVisible();
});

test('opens the old address of the archived lots as the list with the archived filter', async () => {
  const { groupId } = await groupWithThreeLots();
  openApplication(`/groups/${groupId}/archived`);
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/groups/${groupId}`);
  });
  expect(window.location.search).toBe('?status=archived');
  await expect(screen.findByText(screenCopy.filter.empty)).resolves.toBeVisible();
});

function statusChip(): HTMLElement {
  return screen.getByRole('combobox', { name: copy.common.status });
}

test('chooses lots on the cards of a small screen', async () => {
  smallScreen();
  await selectingThreeLots();
  const [first = ''] = streets;
  fireEvent.click(await shownLotCheck(first));
  expect(screen.getByText(selectedLotsText(1))).toBeVisible();
  expect(lotCheck(first).closest('li')).toHaveAttribute('data-selected', 'true');
  fireEvent.click(lotCheck(first));
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
  const all = within(selectionBar()).getByRole('checkbox', { name: copy.lot.selectShown });
  fireEvent.click(all);
  expect(screen.getByText(selectedLotsText(LOT_COUNT))).toBeVisible();
  expect(all).toBeChecked();
  fireEvent.click(all);
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
});

test('shows the problem when the lots cannot be archived', async () => {
  const { groupId, ports } = await selectingThreeLots();
  const [first = ''] = streets;
  fireEvent.click(await shownLotCheck(first));
  await archivedDirectly({ archivedAt: '2026-12-11T07:00:00.000Z', groupId, ports, street: first });
  await moveChosen(1, FunnelColumn.DILIGENCE);
  await expect(screen.findByText(problemTexts.archived ?? '')).resolves.toBeVisible();
});

test('shows the checks only while selecting and leaves no link or menu behind them', async () => {
  const { groupId } = await groupWithThreeLots();
  const [first = '', second = ''] = streets;
  const firstName = selectLotText(apartmentTitle(first));
  openApplication(`/groups/${groupId}`);
  const select = await screen.findByRole('button', { name: copy.action.select });
  expect(screen.queryByRole('checkbox', { name: firstName })).toBeNull();
  const rows = screen.getAllByRole('row');
  expect(rows.some((row) => row.querySelector('a.stretched-link') != null)).toBe(true);
  const menuName = startingWith(lotActionsLabel(''));
  expect(screen.getAllByRole('button', { name: menuName })).toHaveLength(streets.length);
  fireEvent.click(select);
  const cancel = screen.getByRole('button', { name: copy.action.cancel });
  expect(
    screen.getAllByRole('row').some((row) => row.querySelector('a.stretched-link') != null),
  ).toBe(false);
  expect(screen.queryAllByRole('button', { name: menuName })).toEqual([]);
  fireEvent.click(screen.getByRole('checkbox', { name: firstName }));
  fireEvent.click(lotCheck(second));
  expect(screen.getByText(selectedLotsText(CHOSEN_COUNT))).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(cancel);
  expect(screen.queryByText(selectedLotsText(CHOSEN_COUNT))).toBeNull();
  expect(screen.queryByRole('checkbox', { name: firstName })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.action.select }));
  expect(screen.getByRole('checkbox', { name: firstName })).toHaveAttribute(
    'aria-checked',
    'false',
  );
});

function apartmentTitle(street: string): string {
  return `${propertyKindLabel(PropertyKind.APARTMENT)} · ${street}`;
}

type DirectArchive = { archivedAt: string; groupId: string; ports: Ports; street: string };

type GroupSetup = { groupId: string; ports: Ports };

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
