import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { importLots } from '#source/application/list-import';
import { signIn } from '#source/application/people';
import { comparableReachLabel, copy } from '#source/client/copy';
import { ComparableReach } from '#source/domain/comparable';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, openDialog } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, newGroupPath } from '#tests/support/api-client';
import { sampleLot } from '#tests/support/ports';

const OWNER_EMAIL = 'owner@example.test';
const LOT_AREA_IN_SQUARE_DECIMETERS = 5000;

function type(field: HTMLElement, value: string): void {
  fireEvent.input(field, { target: { value } });
}

test('records a listing, suggests a sale price, and uses it', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(
    worker.ports,
    owner,
    groupId,
    [sampleLot({ privateAreaInSquareDecimeters: LOT_AREA_IN_SQUARE_DECIMETERS })],
    'list.csv',
  );
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  openApplication(`/opportunities/${opportunity?.id ?? ''}`);
  fireEvent.click(await screen.findByRole('tab', { name: copy.lot.tabCheck }));
  const heading = await screen.findByRole('heading', {
    level: 2,
    name: copy.comparable.title,
  });
  const panel = heading.closest('section') ?? document.body;
  expect(panel).toHaveTextContent('Nenhum anúncio registrado');
  const dialog = await openDialog(panel, copy.comparable.add);
  type(within(dialog).getByLabelText(copy.comparable.link), 'https://www.olx.com.br/anuncio/1');
  type(within(dialog).getByLabelText(copy.comparable.price), '300.000,00');
  type(within(dialog).getByLabelText(copy.comparable.area), '60');
  await chooseOption(within(dialog).getByLabelText(copy.comparable.reach), 'Mesma rua');
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(panel).toHaveTextContent(/1 anúncio · mediana de R\$\s5\.000,00 por m²/u);
  });
  expect(panel).toHaveTextContent(comparableReachLabel(ComparableReach.STREET));
  expect(panel).toHaveTextContent('Com menos de 3 anúncios a mediana é fraca.');
  expect(panel).toHaveTextContent(/Venda sugerida: R\$\s225\.000,00/u);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(panel).getByRole('button', { name: copy.comparable.adoptPrice }));
  await waitFor(() => {
    expect(worker.requests).toContain(
      `POST /api/opportunities/${opportunity?.id ?? ''}/comparables/sale-price`,
    );
  });
  fireEvent.click(within(panel).getByRole('button', { name: copy.action.remove }));
  await expect(within(panel).findByText(/Nenhum anúncio registrado/u)).resolves.toBeVisible();
  const again = await openDialog(panel, copy.comparable.add);
  expect(within(again).getByLabelText(copy.comparable.observedOn)).not.toHaveValue('');
  type(within(again).getByLabelText(copy.comparable.price), '0');
  type(within(again).getByLabelText(copy.comparable.link), 'https://www.olx.com.br/anuncio/2');
  type(within(again).getByLabelText(copy.comparable.area), '60');
  fireEvent.click(within(again).getByRole('button', { name: copy.action.save }));
  await expect(within(again).findByRole('alert')).resolves.toHaveTextContent(
    'Digite o preço pedido no anúncio, maior que zero.',
  );
});
