import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { CreatedLot } from '#source/contract/api.ts';
import { importLots } from '#source/application/list-import.ts';
import { signIn } from '#source/application/people.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client.ts';
import { sampleLot } from '#tests/support/ports.ts';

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
      address: 'Rua A, 1',
      city: 'Aracaju',
      kind: 'apartment',
      neighborhood: 'Centro',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'se',
    }),
  );
  const opportunityId = created.opportunity.id;
  openApplication(`/opportunities/${opportunityId}`);
  fireEvent.click(await screen.findByRole('link', { name: 'Editar lote' }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /^Editar lote / }),
  ).resolves.toBeVisible();
  expect(document.title).toBe('Editar lote · knockdown');
  expect(screen.getByText(/O que veio da importação aparece bloqueado/u)).toBeVisible();
  expect(screen.getByText(/^Editando um lote já registrado · /u)).toBeVisible();
  expect(screen.getByLabelText('Logradouro')).toHaveValue('Rua A, 1');
  expect(screen.getByLabelText('Logradouro')).toBeEnabled();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.input(screen.getByLabelText('Bairro'), { target: { value: 'Jabotiana' } });
  fireEvent.input(screen.getByLabelText('Preço mínimo da 1ª praça (R$)'), {
    target: { value: '82.000,00' },
  });
  fireEvent.input(screen.getByLabelText('Andar'), { target: { value: String(FLOOR_NUMBER) } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/opportunities/${opportunityId}`);
  });
  const saved = await worker.ports.opportunities.find(opportunityId);
  expect(saved?.lot).toMatchObject({
    address: 'Rua A, 1',
    floorNumber: FLOOR_NUMBER,
    neighborhood: 'Jabotiana',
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
  await expect(screen.findByLabelText('Logradouro')).resolves.toBeDisabled();
  expect(screen.getByLabelText('Preço mínimo da 1ª praça (R$)')).toBeDisabled();
  expect(screen.getByLabelText('Link')).toBeDisabled();
  expect(screen.getByLabelText('Descrição')).toHaveAttribute('readonly');
  expect(
    screen.getAllByText('Veio da importação da CAIXA e fica bloqueado.').length,
  ).toBeGreaterThan(0);
  expect(screen.getByLabelText('Banheiros')).toBeEnabled();
  fireEvent.input(screen.getByLabelText('Banheiros'), { target: { value: '1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/opportunities/${imported?.id ?? ''}`);
  });
  const saved = await worker.ports.opportunities.find(imported?.id ?? '');
  expect(saved?.lot.bathroomCount).toBe(1);
  expect(saved?.lot.priceInCents).toBe(imported?.lot.priceInCents);
});
