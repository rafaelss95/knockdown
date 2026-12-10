import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption } from '#tests/client/controls.ts';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { apiClient, newGroupPath } from '#tests/support/api-client.ts';

const PRICE_IN_CENTS = 12_000_000;

function type(label: string, value: string): void {
  fireEvent.input(screen.getByLabelText(label), { target: { value } });
}

test('adds a lot by hand and opens it', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  openApplication(`/groups/${groupId}/opportunities/new`);
  await screen.findByRole('heading', { name: 'Registrar lote manualmente' });
  expect(within(appBar()).getByRole('link', { name: 'Lotes' })).toHaveAttribute(
    'href',
    `/groups/${groupId}`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type('Endereço', 'Rua Nova, 9');
  type('Estado', 'Sergipe');
  fireEvent.submit(screen.getByLabelText('Endereço').closest('form') ?? document.body);
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Digite o estado com duas letras, como SE.',
  );
  type('Estado', 'se');
  type('Cidade', 'Aracaju');
  type('Preço', '120.000,00');
  await chooseOption(screen.getByLabelText('Tipo de imóvel'), 'Terreno');
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /^Terreno · /u }),
  ).resolves.toBeVisible();
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/opportunities/${opportunity?.id ?? ''}`);
  });
  expect(opportunity?.lot.priceInCents).toBe(PRICE_IN_CENTS);
});
