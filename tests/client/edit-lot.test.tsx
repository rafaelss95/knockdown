import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { CreatedLot } from '#source/contract/api';
import { importLots } from '#source/application/list-import';
import { signIn } from '#source/application/people';
import { copy, editLotTitle, lastModifiedText, pageTitle } from '#source/client/copy';
import { dialogSearch } from '#source/client/dialog-routing';
import { EDIT_LOT_ROUTE } from '#source/client/features/lot/edit-lot-dialog';
import { formatShortMoment } from '#source/client/format';
import { lotTitle } from '#source/client/lot-summary';
import { editLotPath, lotPath } from '#source/client/paths';
import { markupProblems } from '#tests/client/clean-markup';
import { loadedDialog } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client';
import { sampleCity, sampleNeighborhood, sampleStreetAddress } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

const PRICE_IN_CENTS = 9_000_000;
const EDITED_PRICE_IN_CENTS = 8_200_000;
const FLOOR_NUMBER = 3;

async function newGroup(worker: ReturnType<typeof serveLocalWorker>): Promise<string> {
  const groupPath = await newGroupPath(apiClient(worker.ports));
  return groupPath.replace('/api/groups/', '');
}

test('edits a lot registered by hand from its page and saves who changed it', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const created = await jsonOf<CreatedLot>(
    apiClient(worker.ports).post(`/api/groups/${groupId}/opportunities`, {
      address: sampleStreetAddress,
      city: sampleCity,
      kind: 'apartment',
      neighborhood: 'Centro',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  const opportunityId = created.opportunity.id;
  openApplication(`/opportunities/${opportunityId}`);
  fireEvent.click(await screen.findByRole('button', { name: copy.lot.edit }));
  const dialog = await loadedDialog(
    await loadedDialog(
      await screen.findByRole('dialog', {
        name: editLotTitle(created.opportunity.lot.sourceIdentifier),
      }),
    ),
  );
  await waitFor(() => {
    expect(`${window.location.pathname}${window.location.search}`).toBe(
      `${lotPath(opportunityId)}${dialogSearch(EDIT_LOT_ROUTE)}`,
    );
  });
  expect(within(dialog).getByText(copy.lot.editNote)).toBeVisible();
  expect(
    within(dialog).getByText(lastModifiedText(formatShortMoment(created.opportunity.updatedAt))),
  ).toBeVisible();
  expect(screen.getByLabelText(copy.address.street)).toHaveValue(sampleStreetAddress);
  expect(screen.getByLabelText(copy.address.street)).toBeEnabled();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(screen.getByLabelText(copy.address.neighborhood), {
    target: { value: sampleNeighborhood },
  });
  fireEvent.input(screen.getByLabelText('Preço mínimo da 1ª praça (R$)'), {
    target: { value: '82.000,00' },
  });
  fireEvent.input(screen.getByLabelText(copy.property.floor), {
    target: { value: String(FLOOR_NUMBER) },
  });
  fireEvent.click(screen.getByRole('button', { name: copy.action.saveChanges }));
  await expect(screen.findByText(copy.lot.updated)).resolves.toBeVisible();
  await waitFor(() => {
    expect(window.location.search).toBe('');
  });
  expect(window.location.pathname).toBe(lotPath(opportunityId));
  expect(document.title).toBe(pageTitle(lotTitle(created.opportunity.lot)));
  const saved = await worker.ports.opportunities.find(opportunityId);
  expect(saved?.lot).toMatchObject({
    address: sampleStreetAddress,
    floorNumber: FLOOR_NUMBER,
    neighborhood: sampleNeighborhood,
    priceInCents: EDITED_PRICE_IN_CENTS,
  });
});

test('locks what came from the CAIXA list and saves what a member fills in', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, 'owner@example.test');
  await importLots(worker.ports, owner, groupId, [sampleLot({ bathroomCount: null })], 'list.csv');
  const [imported] = await worker.ports.opportunities.forGroup(groupId);
  openApplication(`/opportunities/${imported?.id ?? ''}/edit`);
  await expect(screen.findByLabelText(copy.address.street)).resolves.toBeDisabled();
  expect(screen.getByLabelText('Preço mínimo da 1ª praça (R$)')).toBeDisabled();
  expect(screen.getByLabelText(copy.lot.link)).toBeDisabled();
  expect(screen.getByLabelText(copy.lot.link)).toHaveAccessibleDescription(copy.lot.lockedByImport);
  expect(screen.queryByText(copy.lot.linkHint)).toBeNull();
  expect(screen.getByLabelText(copy.common.description)).toBeDisabled();
  expect(screen.getAllByText(copy.lot.lockedByImport).length).toBeGreaterThan(0);
  expect(screen.getByLabelText(copy.filter.bathrooms)).toBeEnabled();
  fireEvent.input(screen.getByLabelText(copy.filter.bathrooms), { target: { value: '1' } });
  fireEvent.click(screen.getByRole('button', { name: copy.action.saveChanges }));
  await waitFor(() => {
    expect(`${window.location.pathname}${window.location.search}`).toBe(
      lotPath(imported?.id ?? ''),
    );
  });
  const saved = await worker.ports.opportunities.find(imported?.id ?? '');
  expect(saved?.lot.bathroomCount).toBe(1);
  expect(saved?.lot.priceInCents).toBe(imported?.lot.priceInCents);
});

test('closes the edit dialog back to the lot page without saving', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, 'owner@example.test');
  await importLots(worker.ports, owner, groupId, [sampleLot({ bathroomCount: null })], 'list.csv');
  const [imported] = await worker.ports.opportunities.forGroup(groupId);
  const opportunityId = imported?.id ?? '';
  openApplication(editLotPath(opportunityId));
  const dialog = await loadedDialog(await loadedDialog(await screen.findByRole('dialog')));
  expect(window.location.search).toBe(dialogSearch(EDIT_LOT_ROUTE));
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  await waitFor(() => {
    expect(`${window.location.pathname}${window.location.search}`).toBe(lotPath(opportunityId));
  });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: copy.lot.edit })).toBeVisible();
  const saved = await worker.ports.opportunities.find(opportunityId);
  expect(saved?.lot.bathroomCount).toBeNull();
});
