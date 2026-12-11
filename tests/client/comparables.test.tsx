import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { importLots } from '#source/application/list-import.ts';
import { signIn } from '#source/application/people.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption, openDialog } from '#tests/client/controls.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { apiClient, newGroupPath } from '#tests/support/api-client.ts';
import { sampleLot } from '#tests/support/ports.ts';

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
  fireEvent.click(await screen.findByRole('tab', { name: 'Conferir' }));
  const heading = await screen.findByRole('heading', {
    level: 2,
    name: 'Comparáveis de mercado',
  });
  const panel = heading.closest('section') ?? document.body;
  expect(panel).toHaveTextContent('Nenhum anúncio registrado');
  const dialog = await openDialog(panel, 'Adicionar anúncio');
  type(within(dialog).getByLabelText('Link do anúncio'), 'https://www.olx.com.br/anuncio/1');
  type(within(dialog).getByLabelText('Preço pedido (R$)'), '300.000,00');
  type(within(dialog).getByLabelText('Área (m²)'), '60');
  await chooseOption(within(dialog).getByLabelText('Onde fica'), 'Mesma rua');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(panel).toHaveTextContent(/1 anúncio · mediana de R\$\s5\.000,00 por m²/u);
  });
  expect(panel).toHaveTextContent('Mesma rua');
  expect(panel).toHaveTextContent('Com menos de 3 anúncios a mediana é fraca.');
  expect(panel).toHaveTextContent(/Venda sugerida: R\$\s225\.000,00/u);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(panel).getByRole('button', { name: 'Usar como hipótese' }));
  await waitFor(() => {
    expect(worker.requests).toContain(
      `POST /api/opportunities/${opportunity?.id ?? ''}/comparables/sale-price`,
    );
  });
  fireEvent.click(within(panel).getByRole('button', { name: 'Remover' }));
  await expect(within(panel).findByText(/Nenhum anúncio registrado/u)).resolves.toBeVisible();
  const again = await openDialog(panel, 'Adicionar anúncio');
  expect(within(again).getByLabelText('Data da consulta')).not.toHaveValue('');
  type(within(again).getByLabelText('Preço pedido (R$)'), '0');
  type(within(again).getByLabelText('Link do anúncio'), 'https://www.olx.com.br/anuncio/2');
  type(within(again).getByLabelText('Área (m²)'), '60');
  fireEvent.click(within(again).getByRole('button', { name: 'Salvar' }));
  await expect(within(again).findByRole('alert')).resolves.toHaveTextContent(
    'Digite o preço pedido no anúncio, maior que zero.',
  );
});
