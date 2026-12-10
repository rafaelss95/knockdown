import { fireEvent, screen, waitFor, within } from '@solidjs/testing-library';
import { flush } from 'solid-js';
import { expect, test } from 'vitest';
import { importLots } from '#source/application/list-import.ts';
import { signIn } from '#source/application/people.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { apiClient, newGroupPath } from '#tests/support/api-client.ts';
import { sampleLot } from '#tests/support/ports.ts';

const OWNER_EMAIL = 'owner@example.test';
const PHOTO_LINK = 'https://venda-imoveis.caixa.gov.br/fotos/F844441140484021.jpg';
const TITLE = 'Apartamento · Rua Exemplo, 100, Apto 201';

async function groupWithLots(): Promise<GroupWithLots> {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(
    worker.ports,
    owner,
    groupId,
    [
      sampleLot({ bathroomCount: 1, photoLink: PHOTO_LINK, sourceIdentifier: 'lot-a' }),
      sampleLot({ address: 'Rua Dois, 2', sourceIdentifier: 'lot-b' }),
    ],
    'showcase.csv',
  );
  return { groupId, worker };
}

test('opens the test screen from the list and back with the same filters', async () => {
  const { groupId } = await groupWithLots();
  openApplication(`/groups/${groupId}?bedrooms=2`);
  const link = await screen.findByRole('link', { name: 'Testar o visual novo' });
  expect(link).toHaveAttribute('href', `/groups/${groupId}/showcase?bedrooms=2`);
  fireEvent.click(link);
  const back = await screen.findByRole('link', { name: 'Voltar ao visual atual' });
  expect(back).toHaveAttribute('href', `/groups/${groupId}?bedrooms=2`);
  expect(within(appBar()).getByRole('link', { name: 'Lotes' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('shows each lot as a card with its facts, its verdict, and the triage votes', async () => {
  const { groupId, worker } = await groupWithLots();
  openApplication(`/groups/${groupId}/showcase`);
  const title = await screen.findByRole('link', { name: TITLE });
  const card = title.closest('li') ?? document.body;
  expect(screen.getByText('2 lotes')).toBeVisible();
  expect(within(card).getByAltText(/^Foto da CAIXA de Apartamento/u)).toHaveAttribute(
    'src',
    PHOTO_LINK,
  );
  expect(within(card).getByRole('list', { name: 'Situação do lote' })).toHaveTextContent(
    'Sem data de leilão',
  );
  expect(card).toHaveTextContent('2 quartos');
  expect(card).toHaveTextContent('1 banheiro');
  expect(card).toHaveTextContent('lot-a');
  expect(card).toHaveTextContent('Veredito');
  expect(card).toHaveTextContent('Venda estimada');
  expect(card).toHaveTextContent('Lance mínimo');
  expect(within(card).getByRole('link', { name: 'Ver no mapa' })).toHaveAttribute(
    'target',
    '_blank',
  );
  const other = screen.getByRole('link', { name: 'Apartamento · Rua Dois, 2' }).closest('li');
  expect(other?.querySelector('.showcase-photo-empty')).not.toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  const analyze = within(card).getByRole('button', { name: 'Analisar' });
  fireEvent.click(analyze);
  flush();
  expect(analyze).toHaveAttribute('aria-pressed', 'true');
  await waitFor(() => {
    expect(worker.requests.filter((request) => request.startsWith('POST'))).toHaveLength(1);
  });
});

test('lists the active filters as links that remove them', async () => {
  const { groupId } = await groupWithLots();
  openApplication(`/groups/${groupId}/showcase?verdict=incomplete&bedrooms=2&order=discount`);
  const chips = await screen.findByRole('list', { name: 'Filtros ativos' });
  const verdict = within(chips).getByRole('link', { name: 'Remover o filtro Falta dado' });
  expect(verdict).toHaveAttribute('href', `/groups/${groupId}/showcase?bedrooms=2&order=discount`);
  expect(
    within(chips).getByRole('link', { name: 'Remover o filtro Quartos: 2 ou mais' }),
  ).toHaveAttribute('href', `/groups/${groupId}/showcase?verdict=incomplete&order=discount`);
  expect(screen.getByRole('link', { name: 'Limpar filtros' })).toHaveAttribute(
    'href',
    `/groups/${groupId}/showcase?order=discount`,
  );
  fireEvent.click(verdict);
  await waitFor(() => {
    expect(window.location.search).toBe('?bedrooms=2&order=discount');
  });
});

test('switches between a list and a grid and opens the filters on small screens', async () => {
  const { groupId } = await groupWithLots();
  openApplication(`/groups/${groupId}/showcase`);
  await screen.findByRole('link', { name: TITLE });
  const list = document.querySelector('.showcase-list');
  expect(list).toHaveAttribute('data-layout', 'list');
  fireEvent.click(screen.getByRole('button', { name: 'Ver em grade' }));
  flush();
  expect(list).toHaveAttribute('data-layout', 'grid');
  expect(screen.getByRole('button', { name: 'Ver em grade' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Ver em lista' }));
  flush();
  expect(list).toHaveAttribute('data-layout', 'list');
  const toggle = screen.getByRole('button', { name: 'Filtros' });
  const filters = screen.getByRole('complementary', { name: 'Filtrar a lista' });
  expect(filters).not.toHaveAttribute('data-open');
  fireEvent.click(toggle);
  flush();
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(filters).toHaveAttribute('data-open', 'true');
  expect(within(filters).getByText('Imóvel')).toBeInTheDocument();
  fireEvent.change(within(filters).getByLabelText('Quartos'), { target: { value: '3' } });
  fireEvent.click(within(filters).getByRole('button', { name: 'Filtrar' }));
  await waitFor(() => {
    expect(window.location.search).toBe('?bedrooms=3');
  });
  expect(window.location.pathname).toBe(`/groups/${groupId}/showcase`);
  await expect(screen.findByText('Nenhum lote atende a esses filtros.')).resolves.toBeVisible();
});

type GroupWithLots = {
  groupId: string;
  worker: ReturnType<typeof serveLocalWorker>;
};
