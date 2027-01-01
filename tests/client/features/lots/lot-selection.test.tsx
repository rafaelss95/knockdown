import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { Ports } from '#source/application/ports';
import { copy, problemText } from '#source/client/copy';
import { lotTitle } from '#source/client/lot-summary';
import { funnelColumnLabel, lotActionsLabel } from '#source/client/texts/group-labels';
import {
  archiveTitle,
  archivedDoneText,
  moveLotsTitle,
  movedLotsText,
  selectLotText,
  selectedLotsText,
} from '#source/client/texts/selection-texts';
import { FunnelColumn } from '#source/domain/funnel';
import { MAXIMUM_SELECTED_COUNT } from '#source/domain/lot-selection';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  dialogClosed,
  shownTooltip,
  startingWith,
  typeInto,
} from '#tests/client/controls';
import { HeldObserver } from '#tests/client/held-observer';
import { openApplication } from '#tests/client/local-worker';
import {
  LOT_COUNT,
  SELECTION_PATTERN,
  apartmentTitle,
  groupWithThreeLots,
  identifierAt,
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
import { hasPart, roleAround } from '#tests/client/parts';
import { smallScreen } from '#tests/client/small-screen';
import { workerGroupWithLots } from '#tests/client/worker-lots';
import { fakeAddresses, fakeSource } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';
import { required } from '#tests/support/required';

const CHOSEN_PAIR_COUNT = 2;
const CHOSEN_COUNT = 2;
const LONG_LIST_COUNT = 51;
const LONG_LIST_TEST_TIMEOUT_IN_MILLISECONDS = 15_000;
const FIRST_PRICE_IN_CENTS = 10_000_000;

async function columnOf(ports: Ports, groupId: string, street: string): Promise<string> {
  const opportunities = await ports.opportunities.forGroup(groupId);
  return (
    opportunities.find((opportunity) => opportunity.lot.address === street)?.funnelColumn ?? ''
  );
}

test('moves the chosen lots to a column and asks why before a move that goes back', async () => {
  const { groupId, ports } = await selectingThreeLots();
  const [first = '', second = '', third = ''] = streets;
  fireEvent.click(await shownLotCheck(first));
  fireEvent.click(lotCheck(second));
  expect(screen.getByText(selectedLotsText(CHOSEN_COUNT))).toBeVisible();
  expect(roleAround(lotCheck(second), 'row')).toHaveAttribute('data-selected', 'true');
  expect(roleAround(lotCheck(third), 'row')).not.toHaveAttribute('data-selected');
  expect(selectionBar().compareDocumentPosition(lotCheck(third))).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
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

test('keeps the lot to move in the address until the window closes', async () => {
  const { groupId } = await groupWithThreeLots();
  const [, second = ''] = streets;
  openApplication(`/groups/${groupId}`);
  const menu = await pressLotMenu(second, moveLotsTitle(1));
  const dialog = await shownMoveDialog();
  expect(location.search).toMatch(/^\?move=[\w-]+$/u);
  fireEvent.keyDown(dialog, { key: 'Escape' });
  await dialogClosed();
  expect(location.search).toBe('');
  await waitFor(() => {
    expect(menu).toHaveFocus();
  });
});

test('opens the lots to move again from the address', async () => {
  const { groupId, ports } = await groupWithThreeLots();
  const opportunities = await ports.opportunities.forGroup(groupId);
  const chosen = opportunities.slice(0, CHOSEN_COUNT);
  const search = `?move=${chosen.map(({ id }) => id).join(',')}`;
  openApplication(`/groups/${groupId}${search}`);
  const dialog = await shownMoveDialog(CHOSEN_COUNT);
  for (const { lot } of chosen) {
    expect(within(dialog).getByText(lotTitle(lot))).toBeVisible();
  }
  expect(location.search).toBe(search);
  fireEvent.keyDown(dialog, { key: 'Escape' });
  await dialogClosed();
  expect(location.search).toBe('');
});

test(
  'opens a lot to move that only a later page of the list holds',
  async () => {
    const lots = fakeAddresses(LONG_LIST_COUNT).map((address, index) =>
      sampleLot({ address, priceInCents: FIRST_PRICE_IN_CENTS + index, sourceIdentifier: address }),
    );
    const { groupId, worker } = await workerGroupWithLots(lots);
    const opportunities = await worker.ports.opportunities.forGroup(groupId);
    const last = required(
      opportunities.find(({ lot }) => lot.address === required(lots.at(-1)).address),
    );
    const search = `?order=price&move=${last.id}`;
    vi.stubGlobal('IntersectionObserver', HeldObserver);
    openApplication(`/groups/${groupId}${search}`);
    await screen.findByText(moveLotsTitle(1), {}, { timeout: 10_000 });
    const dialog = await shownMoveDialog();
    expect(within(dialog).getByText(lotTitle(last.lot))).toBeVisible();
    expect(location.search).toBe(search);
  },
  LONG_LIST_TEST_TIMEOUT_IN_MILLISECONDS,
);

test.each([
  { ids: ['missing'], name: 'a lot that no page holds' },
  { ids: Array.from({ length: MAXIMUM_SELECTED_COUNT + 1 }, String), name: 'too many lots' },
])('drops $name from the address', async ({ ids }) => {
  const { groupId } = await groupWithThreeLots();
  openApplication(`/groups/${groupId}?move=${ids.join(',')}`);
  await waitFor(() => {
    expect(location.search).toBe('');
  });
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('keeps the lots to move open while the address drops a filter that is not valid', async () => {
  const { groupId, ports } = await groupWithThreeLots();
  const [chosen] = await ports.opportunities.forGroup(groupId);
  const search = `?move=${required(chosen).id}`;
  openApplication(`/groups/${groupId}${search}&state=ZZ`);
  const dialog = await shownMoveDialog();
  await waitFor(() => {
    expect(location.search).toBe(search);
  });
  const stage = within(dialog).getByLabelText(copy.funnel.stage);
  await chooseOption(stage, funnelColumnLabel(FunnelColumn.DILIGENCE));
  expect(location.search).toBe(search);
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(movedLotsText(FunnelColumn.DILIGENCE, 1))).resolves.toBeVisible();
});

test('acts on the lot whose menu opened the dialog and gives the focus back to that menu', async () => {
  const { groupId, ports } = await groupWithThreeLots();
  const [first = '', second = '', third = ''] = streets;
  openApplication(`/groups/${groupId}`);
  const firstMenu = await pressLotMenu(first, moveLotsTitle(1));
  const dialog = await shownMoveDialog();
  const firstTitle = apartmentTitle(first);
  expect(within(dialog).getByRole('listitem')).toHaveTextContent(firstTitle);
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
  const secondTitle = apartmentTitle(second);
  expect(within(confirmed).getByRole('listitem')).toHaveTextContent(secondTitle);
  fireEvent.click(within(confirmed).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(archivedDoneText(1))).resolves.toBeVisible();
  const opportunities = await ports.opportunities.forGroup(groupId);
  const archived = opportunities.filter((opportunity) => opportunity.archive != null);
  expect(archived.map((opportunity) => opportunity.lot.address)).toStrictEqual([second]);
});

test('closes the dialog of a lot when the person goes back to another list', async () => {
  const { groupId } = await groupWithThreeLots();
  const [first = '', second = ''] = streets;
  openApplication(`/groups/${groupId}`);
  const secondTitle = apartmentTitle(second);
  await screen.findByRole('button', { name: lotActionsLabel(secondTitle) });
  history.pushState(null, '', `/groups/${groupId}?search=${identifierAt(0)}`);
  dispatchEvent(new PopStateEvent('popstate'));
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: lotActionsLabel(secondTitle) })).toBeNull();
  });
  await pressLotMenu(first, moveLotsTitle(1));
  await shownMoveDialog();
  history.back();
  await screen.findByRole('button', { name: lotActionsLabel(secondTitle) });
  await dialogClosed();
  expect(location.search).not.toContain('dialog');
});

test('chooses lots on the cards of a small screen', async () => {
  smallScreen();
  await selectingThreeLots();
  const [first = ''] = streets;
  fireEvent.click(await shownLotCheck(first));
  expect(screen.getByText(selectedLotsText(1))).toBeVisible();
  expect(roleAround(lotCheck(first), 'listitem')).toHaveAttribute('data-selected', 'true');
  fireEvent.click(lotCheck(first));
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
  const all = within(selectionBar()).getByRole('checkbox', { name: copy.lot.selectShown });
  fireEvent.click(all);
  expect(screen.getByText(selectedLotsText(LOT_COUNT))).toBeVisible();
  expect(all).toBeChecked();
  fireEvent.click(all);
  expect(screen.getByText(selectedLotsText(0))).toBeVisible();
});

test('shows the checks only while selecting and leaves no link or menu behind them', async () => {
  const { groupId } = await groupWithThreeLots();
  const [first = '', second = ''] = streets;
  const firstTitle = apartmentTitle(first);
  const firstName = selectLotText(firstTitle);
  openApplication(`/groups/${groupId}`);
  const select = await screen.findByRole('button', { name: copy.action.select });
  expect(screen.queryByRole('checkbox', { name: firstName })).toBeNull();
  const rows = screen.getAllByRole('row');
  expect(rows.some((row) => hasPart(row, 'stretched-link'))).toBe(true);
  const menuName = startingWith(lotActionsLabel(''));
  expect(screen.getAllByRole('button', { name: menuName })).toHaveLength(streets.length);
  fireEvent.click(select);
  const cancel = screen.getByRole('button', { name: copy.action.cancel });
  expect(screen.getAllByRole('row').some((row) => hasPart(row, 'stretched-link'))).toBe(false);
  expect(screen.queryAllByRole('button', { name: menuName })).toStrictEqual([]);
  fireEvent.click(screen.getByRole('checkbox', { name: firstName }));
  fireEvent.click(lotCheck(second));
  expect(screen.getByText(selectedLotsText(CHOSEN_COUNT))).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(cancel);
  expect(screen.queryByText(selectedLotsText(CHOSEN_COUNT))).toBeNull();
  expect(screen.queryByRole('checkbox', { name: firstName })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.action.select }));
  expect(screen.getByRole('checkbox', { name: firstName })).toHaveAttribute(
    'aria-checked',
    'false',
  );
});
