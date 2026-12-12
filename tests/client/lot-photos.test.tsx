import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { CreatedLot } from '#source/contract/api';
import { importLots } from '#source/application/list-import';
import { signIn } from '#source/application/people';
import { copy, openPhotosText } from '#source/client/copy';
import { loadedDialog } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client';
import { sampleCity, sampleStreetAddress } from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

const PHOTO_LINK = 'https://venda-imoveis.caixa.gov.br/fotos/F100000000000121.jpg';
const PRICE_IN_CENTS = 9_000_000;

test('shows the CAIXA photo of a lot with its origin and opens it larger', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  const owner = await signIn(worker.ports, 'owner@example.test');
  await importLots(
    worker.ports,
    owner,
    groupId,
    [sampleLot({ photoLink: PHOTO_LINK })],
    'list.csv',
  );
  const [imported] = await worker.ports.opportunities.forGroup(groupId);
  openApplication(`/opportunities/${imported?.id ?? ''}`);
  const open = await screen.findByRole('button', { name: openPhotosText(1) });
  expect(screen.getByText('1 / 1')).toBeVisible();
  fireEvent.click(open);
  const viewer = await loadedDialog(await screen.findByRole('dialog', { name: copy.photo.title }));
  expect(within(viewer).getByText(/^foto da CAIXA · lida em \d{2}\/\d{2}$/u)).toBeVisible();
  expect(within(viewer).getByRole('img')).toHaveAttribute('src', PHOTO_LINK);
});

test('leaves the photos out of a lot without a photo', async () => {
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
  expect(screen.queryByRole('button', { name: 'Ver a foto' })).toBeNull();
});
