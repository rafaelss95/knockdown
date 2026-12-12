import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { copy } from '#source/client/copy';
import { comparableReachLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { ComparableReach } from '#source/domain/comparable';
import { markupProblems } from '#tests/client/clean-markup';
import { chooseOption, openDialog, typeInto } from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { workerGroupWithLots } from '#tests/client/worker-lots';
import { sampleLot } from '#tests/support/ports';

const LOT_AREA_IN_SQUARE_DECIMETERS = 5000;

test('records a listing, suggests a sale price, and uses it', async () => {
  const { groupId, worker } = await workerGroupWithLots(
    [sampleLot({ privateAreaInSquareDecimeters: LOT_AREA_IN_SQUARE_DECIMETERS })],
    'list.csv',
  );
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  openApplication(`/opportunities/${opportunity?.id ?? ''}`);
  fireEvent.click(await screen.findByRole('tab', { name: copy.lot.tabCheck }));
  const heading = await screen.findByRole('heading', {
    level: 2,
    name: screenCopy.comparable.title,
  });
  const panel = heading.closest('section') ?? document.body;
  expect(panel).toHaveTextContent('Nenhum anúncio registrado');
  const dialog = await openDialog(panel, screenCopy.comparable.add);
  typeInto(
    within(dialog).getByLabelText(screenCopy.comparable.link),
    'https://www.olx.com.br/anuncio/1',
  );
  typeInto(within(dialog).getByLabelText(screenCopy.comparable.price), '300.000,00');
  typeInto(within(dialog).getByLabelText(screenCopy.comparable.area), '60');
  await chooseOption(within(dialog).getByLabelText(screenCopy.comparable.reach), 'Mesma rua');
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(panel).toHaveTextContent(/1 anúncio · mediana de R\$\s5\.000,00 por m²/u);
  });
  expect(panel).toHaveTextContent(comparableReachLabel(ComparableReach.STREET));
  expect(panel).toHaveTextContent('Com menos de 3 anúncios a mediana é fraca.');
  expect(panel).toHaveTextContent(/Venda sugerida: R\$\s225\.000,00/u);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(panel).getByRole('button', { name: screenCopy.comparable.adoptPrice }));
  await waitFor(() => {
    expect(worker.requests).toContain(
      `POST /api/opportunities/${opportunity?.id ?? ''}/comparables/sale-price`,
    );
  });
  fireEvent.click(within(panel).getByRole('button', { name: copy.action.remove }));
  await expect(within(panel).findByText(/Nenhum anúncio registrado/u)).resolves.toBeVisible();
  const again = await openDialog(panel, screenCopy.comparable.add);
  expect(within(again).getByLabelText(screenCopy.comparable.observedOn)).not.toHaveValue('');
  typeInto(within(again).getByLabelText(screenCopy.comparable.price), '0');
  typeInto(
    within(again).getByLabelText(screenCopy.comparable.link),
    'https://www.olx.com.br/anuncio/2',
  );
  typeInto(within(again).getByLabelText(screenCopy.comparable.area), '60');
  fireEvent.click(within(again).getByRole('button', { name: copy.action.save }));
  await expect(within(again).findByRole('alert')).resolves.toHaveTextContent(
    'Digite o preço pedido no anúncio, maior que zero.',
  );
});
