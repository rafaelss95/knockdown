import { fireEvent, screen, within } from '@testing-library/react';
import type { Ports } from '#source/application/ports';
import type { FunnelColumn } from '#source/domain/funnel';
import { copy } from '#source/client/copy';
import { funnelColumnLabel, lotActionsLabel } from '#source/client/texts/group-labels';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import {
  moveLotsTitle,
  selectLotText,
  selectedLotsText,
} from '#source/client/texts/selection-texts';
import { PropertyKind } from '#source/domain/lot';
import { anyOf, chooseOption, loadedDialog } from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { partAround } from '#tests/client/parts';
import { workerGroupWithLots } from '#tests/client/worker-lots';
import { fakeAddresses } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

export const LOT_COUNT = 3;
export const SELECTION_PATTERN = anyOf(
  Array.from({ length: LOT_COUNT + 1 }, (_item, count) => selectedLotsText(count)),
);
export const streets = fakeAddresses(LOT_COUNT);

export async function groupWithThreeLots(): Promise<GroupSetup> {
  const lots = streets.map((address, index) =>
    sampleLot({ address, sourceIdentifier: identifierAt(index) }),
  );
  const { groupId, worker } = await workerGroupWithLots(lots);
  return { groupId, ports: worker.ports };
}

export function identifierAt(index: number): string {
  return `30000000000${String(index)}`;
}

export async function startSelecting(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: copy.action.select }));
}

export async function selectingThreeLots(): Promise<GroupSetup> {
  const setup = await groupWithThreeLots();
  openApplication(`/groups/${setup.groupId}`);
  await startSelecting();
  return setup;
}

export function shownLotCheck(street: string): Promise<HTMLElement> {
  return screen.findByRole('checkbox', { name: selectLotText(apartmentTitle(street)) });
}

export async function moveChosen(chosenCount: number, column: FunnelColumn): Promise<HTMLElement> {
  fireEvent.click(within(selectionBar()).getByRole('button', { name: moveLotsTitle(chosenCount) }));
  const dialog = await shownMoveDialog(chosenCount);
  await chooseOption(within(dialog).getByLabelText(copy.funnel.stage), funnelColumnLabel(column));
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  return dialog;
}

export async function pressLotMenu(street: string, action: string): Promise<HTMLElement> {
  const menu = await screen.findByRole('button', { name: lotActionsLabel(apartmentTitle(street)) });
  menu.focus();
  fireEvent.click(menu);
  fireEvent.click(await screen.findByRole('menuitem', { name: action }));
  return menu;
}

export async function shownMoveDialog(chosenCount = 1): Promise<HTMLElement> {
  return loadedDialog(await screen.findByRole('dialog', { name: moveLotsTitle(chosenCount) }));
}

export function lotCheck(street: string): HTMLElement {
  return screen.getByRole('checkbox', { name: selectLotText(apartmentTitle(street)) });
}

export function selectionBar(): HTMLElement {
  return partAround(screen.getByText(SELECTION_PATTERN), 'surface');
}

export function apartmentTitle(street: string): string {
  return `${propertyKindLabel(PropertyKind.APARTMENT)} · ${street}`;
}

type GroupSetup = { groupId: string; ports: Ports };
