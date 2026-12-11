import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { CreatedLot } from '#source/contract/api';
import { importLots } from '#source/application/list-import';
import { signIn } from '#source/application/people';
import { runDailyJob } from '#source/application/pipeline-automation';
import { lotPhotoPath } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  dialogClosed,
  openDialog,
  slide,
  toggleOptions,
  chooseSuggestion,
} from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, joinGroup, jsonOf, newGroupPath } from '#tests/support/api-client';
import { referenceDeal } from '#tests/support/deal-setup';
import { sampleLot, testPorts } from '#tests/support/ports';

const OWNER_EMAIL = 'owner@example.test';
const PRICE_IN_CENTS = 9_000_000;
const REFUSED_STATUS = 403;
const LONG_LIST_COUNT = 52;
const NEXT_PAGE_TIMEOUT_IN_MILLISECONDS = 3000;
const RULER_PART_COUNT = 4;
const CHEAP_PRICE_IN_CENTS = 5_000_000;
const DEAR_PRICE_IN_CENTS = 20_000_000;
const RANGE_TOP_IN_CENTS = 10_000_000;
const DISCOUNT_IN_BASIS_POINTS = 3000;
const PHOTO_LINK = 'https://venda-imoveis.caixa.gov.br/fotos/F844441140484021.jpg';

async function newGroup(worker: ReturnType<typeof serveLocalWorker>): Promise<string> {
  const groupPath = await newGroupPath(apiClient(worker.ports));
  return groupPath.replace('/api/groups/', '');
}

async function newLot(
  worker: ReturnType<typeof serveLocalWorker>,
  groupId: string,
): Promise<string> {
  const created = await jsonOf<CreatedLot>(
    apiClient(worker.ports).post(`/api/groups/${groupId}/opportunities`, {
      address: 'Rua A, 1',
      city: 'Aracaju',
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'se',
    }),
  );
  return created.opportunity.id;
}

test('starts an empty group with the way to add a lot and an empty feed', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  openApplication(`/groups/${groupId}`);
  await expect(screen.findByRole('heading', { level: 1 })).resolves.toHaveTextContent('Lotes');
  expect(screen.getByRole('heading', { level: 2, name: 'Partners' })).toBeVisible();
  expect(screen.getByText(/Ainda não há lotes/u)).toBeVisible();
  expect(within(appBar()).getByRole('link', { name: 'Lotes' })).toHaveAttribute(
    'href',
    `/groups/${groupId}`,
  );
  expect(document.title).toBe('Lotes · knockdown');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  const manual = await openDialog(document.body, 'Registrar lote');
  expect(within(manual).getByText(/^Use quando o lote não vem da lista da CAIXA\./u)).toBeVisible();
  expect(within(manual).getByRole('button', { name: 'Salvar' })).toBeEnabled();
  fireEvent.click(within(manual).getByRole('button', { name: 'Registrar manualmente' }));
  fireEvent.input(within(manual).getByLabelText('CEP'), { target: { value: '49000000' } });
  fireEvent.input(within(manual).getByLabelText('Logradouro'), { target: { value: 'Rua Nova' } });
  fireEvent.input(within(manual).getByLabelText('Número'), { target: { value: '9' } });
  await chooseOption(within(manual).getByLabelText('Estado'), 'Sergipe');
  fireEvent.click(within(manual).getByRole('button', { name: 'Salvar' }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /Rua Nova|Apartamento/u }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('link', { name: /CEP 49000-000/u })).toBeVisible();
});

test('asks for the link when Salvar of the lot dialog is pressed early', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  openApplication(`/groups/${groupId}`);
  await screen.findByRole('heading', { level: 1, name: 'Lotes' });
  const manual = await openDialog(document.body, 'Registrar lote');
  expect(within(manual).queryByLabelText('Logradouro')).toBeNull();
  fireEvent.click(within(manual).getByRole('button', { name: 'Salvar' }));
  await expect(within(manual).findByRole('alert')).resolves.toHaveTextContent(
    'Cole o link do lote ou escolha Registrar manualmente.',
  );
  expect(within(manual).queryByLabelText('Logradouro')).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('lists each lot with its facts, its ruler, and the triage votes', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const opportunityId = await newLot(worker, groupId);
  openApplication(`/groups/${groupId}`);
  const title = await screen.findByRole('link', { name: 'Casa' });
  expect(title).toHaveAttribute('href', `/opportunities/${opportunityId}`);
  expect(screen.getByRole('region', { name: 'O que mudou' }).querySelector('.dot')).toBeNull();
  const row = title.closest('tr') ?? document.body;
  expect(row).toHaveTextContent('Aracaju · SE');
  expect(row).toHaveTextContent('R$ 90.000,00');
  expect(row).toHaveTextContent('Em aberto · Descoberto');
  const analyze = screen.getByRole('button', { name: 'Analisar Casa · Rua A, 1' });
  const discard = screen.getByRole('button', { name: 'Descartar Casa · Rua A, 1' });
  expect(discard.compareDocumentPosition(analyze)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(analyze).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(analyze);
  expect(analyze).toHaveAttribute('aria-pressed', 'true');
  expect(analyze).toHaveAttribute('aria-busy', 'true');
  await waitFor(() => {
    expect(
      worker.requests.filter(
        (request) =>
          request !== 'GET /api/groups' &&
          request !== 'GET /api/notifications' &&
          !request.endsWith('/searches'),
      ),
    ).toEqual([
      `GET /api/groups/${groupId}`,
      `POST /api/opportunities/${opportunityId}/votes`,
      `GET /api/groups/${groupId}`,
    ]);
  });
  await waitFor(() => {
    expect(screen.getByRole('button', { name: 'Analisar Casa · Rua A, 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  fireEvent.click(screen.getByRole('button', { name: 'O que mudou' }));
  await expect(screen.findByRole('dialog', { name: 'O que mudou' })).resolves.toHaveTextContent(
    'Registrou um voto',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('pages through a long list as it scrolls', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  const lots = Array.from({ length: LONG_LIST_COUNT }, (_, index) =>
    sampleLot({ sourceIdentifier: `lot-${String(index)}` }),
  );
  await importLots(worker.ports, owner, groupId, lots, 'long.csv');
  vi.stubGlobal('IntersectionObserver', ReachedObserver);
  openApplication(`/groups/${groupId}`);
  await waitFor(
    () => {
      expect(lotRows()).toHaveLength(LONG_LIST_COUNT);
    },
    { timeout: NEXT_PAGE_TIMEOUT_IN_MILLISECONDS },
  );
  expect(screen.queryByText(copy.loadingMoreLots)).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('offers to try again when the next page of lots fails', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  const lots = Array.from({ length: LONG_LIST_COUNT }, (_, index) =>
    sampleLot({ sourceIdentifier: `lot-${String(index)}` }),
  );
  await importLots(worker.ports, owner, groupId, lots, 'long.csv');
  const workerFetch = globalThis.fetch;
  let isFailing = true;
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) => {
    if (isFailing && input.includes('page=2')) {
      throw new TypeError('offline');
    }
    return workerFetch(input, options);
  });
  vi.stubGlobal('IntersectionObserver', ReachedObserver);
  openApplication(`/groups/${groupId}`);
  await expect(
    screen.findByText('Não deu para carregar mais lotes.', undefined, {
      timeout: NEXT_PAGE_TIMEOUT_IN_MILLISECONDS,
    }),
  ).resolves.toBeVisible();
  isFailing = false;
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
  await waitFor(
    () => {
      expect(lotRows()).toHaveLength(LONG_LIST_COUNT);
    },
    { timeout: NEXT_PAGE_TIMEOUT_IN_MILLISECONDS },
  );
});

test('filters and sorts the lots from the filters sheet', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(worker.ports, owner, groupId, [sampleLot()], 'short.csv');
  openApplication(`/groups/${groupId}`);
  fireEvent.click(await screen.findByRole('button', { name: 'Filtros' }));
  const kinds = await screen.findByLabelText('Tipo de imóvel');
  expect(screen.getByRole('checkbox', { name: 'Com elevador' })).not.toBeChecked();
  await toggleOptions(kinds, ['Terreno']);
  expect(screen.queryByRole('checkbox', { name: 'Com elevador' })).toBeNull();
  expect(screen.queryByLabelText('Andar')).toBeNull();
  await toggleOptions(kinds, ['Terreno', 'Apartamento']);
  expect(screen.getByRole('checkbox', { name: 'Com elevador' })).not.toBeChecked();
  await toggleOptions(kinds, ['Casa', 'Terreno']);
  expect(kinds).toHaveTextContent('Apartamento, Casa, Terreno');
  await toggleOptions(kinds, ['Comercial']);
  expect(kinds).toHaveTextContent('Apartamento e mais 3');
  await toggleOptions(kinds, ['Casa', 'Terreno', 'Comercial']);
  slide('Desconto mínimo', DISCOUNT_IN_BASIS_POINTS);
  expect(screen.getByText('30%')).toBeInTheDocument();
  await chooseOption(screen.getByLabelText('Quartos'), '2 ou mais');
  fireEvent.click(screen.getByRole('button', { name: 'Filtrar' }));
  await waitFor(() => {
    expect(window.location.search).toBe('?kind=apartment&minimumDiscount=30&bedrooms=2');
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  await chooseOption(screen.getByRole('combobox', { name: 'Ordenar por' }), 'maior desconto');
  await waitFor(() => {
    expect(window.location.search).toBe(
      '?kind=apartment&minimumDiscount=30&bedrooms=2&order=discount',
    );
  });
  expect(screen.getByRole('combobox', { name: 'Ordenar por' })).toHaveTextContent(
    'Ordenar por: maior desconto',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Filtros · 3' }));
  const kindChoice = await screen.findByLabelText('Tipo de imóvel');
  expect(kindChoice).toHaveTextContent('Apartamento');
  await toggleOptions(kindChoice, ['Apartamento', 'Casa']);
  fireEvent.click(screen.getByRole('button', { name: 'Filtrar' }));
  await expect(screen.findByText(/Nenhum lote atende/u)).resolves.toBeVisible();
  expect(window.location.search).toBe('?kind=house&minimumDiscount=30&bedrooms=2&order=discount');
});

test('filters by state, city, a suggested neighborhood, garage, and floor and clears the search', async () => {
  const worker = serveLocalWorker({
    ...testPorts(),
    places: { address: async () => null, cities: async () => ['Aracaju', 'Lagarto'] },
  });
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(worker.ports, owner, groupId, [sampleLot()], 'short.csv');
  openApplication(`/groups/${groupId}?city=Lagarto`);
  fireEvent.click(await screen.findByRole('button', { name: 'Filtros · 1' }));
  const sheet = await screen.findByRole('dialog', { name: 'Filtros' });
  fireEvent.input(within(sheet).getByLabelText('Bairro'), { target: { value: 'Centro' } });
  await chooseOption(within(sheet).getByLabelText('Estado'), 'Sergipe');
  expect(within(sheet).getByLabelText('Bairro')).toHaveValue('');
  await chooseOption(await within(sheet).findByRole('combobox', { name: 'Cidade' }), 'Aracaju');
  fireEvent.input(within(sheet).getByLabelText('Bairro'), { target: { value: 'jabo' } });
  await chooseSuggestion(within(sheet).getByLabelText('Bairro'), 'Jabotiana');
  expect(within(sheet).getByLabelText('Bairro')).toHaveValue('Jabotiana');
  await chooseOption(within(sheet).getByLabelText('Vagas de garagem'), '1 ou mais');
  fireEvent.input(within(sheet).getByLabelText('Andar'), { target: { value: '2' } });
  fireEvent.click(within(sheet).getByRole('button', { name: 'Filtrar' }));
  await waitFor(() => {
    expect(window.location.search).toBe(
      '?state=SE&city=Aracaju&neighborhood=Jabotiana&parking=1&floor=2',
    );
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  expect(screen.getByRole('button', { name: 'Filtros · 5' })).toBeVisible();
  expect(screen.getByRole('searchbox', { name: 'Lote, bairro ou matrícula' })).toHaveValue('');
  fireEvent.input(screen.getByRole('searchbox', { name: 'Lote, bairro ou matrícula' }), {
    target: { value: ' 84444 ' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
  await waitFor(() => {
    expect(window.location.search).toBe(
      '?state=SE&city=Aracaju&neighborhood=Jabotiana&search=84444&parking=1&floor=2',
    );
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  fireEvent.click(screen.getByRole('button', { name: 'Limpar busca' }));
  await waitFor(() => {
    expect(window.location.search).toBe(
      '?state=SE&city=Aracaju&neighborhood=Jabotiana&parking=1&floor=2',
    );
  });
  expect(screen.queryByRole('button', { name: 'Limpar busca' })).toBeNull();
});

test('says when the search finds no lot and clears only the search', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(worker.ports, owner, groupId, [sampleLot()], 'short.csv');
  openApplication(`/groups/${groupId}?kind=apartment&search=jardins`);
  await expect(screen.findByText('Nenhum lote encontrado para "jardins"')).resolves.toBeVisible();
  expect(
    screen.getByText(
      'A busca considera o número do lote, o bairro e a matrícula. Tente outro termo ou limpe a busca para ver todos os lotes.',
    ),
  ).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(screen.getByRole('link', { name: 'Limpar busca' }));
  await waitFor(() => {
    expect(window.location.search).toBe('?kind=apartment');
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
});

test('undoes an automatic move from the feed', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const opportunityId = await newLot(worker, groupId);
  const client = apiClient(worker.ports);
  await client.post(`/api/opportunities/${opportunityId}/votes`, {
    choice: 'for',
    subject: 'triage',
  });
  await client.post(`/api/opportunities/${opportunityId}/documents`, {
    noticeLink: 'https://example.test/notice.pdf',
    propertyRecordLink: 'https://example.test/record.pdf',
  });
  await runDailyJob(worker.ports);
  openApplication(`/groups/${groupId}`);
  fireEvent.click(await screen.findByRole('button', { name: 'O que mudou' }));
  const undo = await screen.findByRole('button', { name: 'Desfazer' });
  expect(screen.getByRole('dialog', { name: 'O que mudou' })).toHaveTextContent(
    'Edital, Matrícula',
  );
  expect(within(undo.closest('li') ?? document.body).getByText('Automático')).toBeVisible();
  fireEvent.click(undo);
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull();
  });
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunity?.isHeld).toBe(true);
});

test('alerts the latest change of a lot in the changes strip', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const opportunityId = await newLot(worker, groupId);
  await apiClient(worker.ports).post(`/api/opportunities/${opportunityId}/fields`, {
    evidence: { evidenceClass: 'confirmed', source: 'Edital' },
    field: 'appraisal-value',
    value: 15_000_000,
  });
  openApplication(`/groups/${groupId}`);
  await expect(
    screen.findByText(
      /^Alerta: valor de avaliação do lote .+ mudou\. O veredito foi recalculado\.$/u,
    ),
  ).resolves.toBeVisible();
  expect(screen.getByRole('region', { name: 'O que mudou' }).querySelector('.dot')).not.toBeNull();
});

test('saves a search for the person on this device and removes it', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  await newLot(worker, groupId);
  openApplication(`/groups/${groupId}?kind=house`);
  fireEvent.click(await screen.findByRole('button', { name: 'Minhas buscas' }));
  await expect(screen.findByText('Nenhuma busca salva ainda.')).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('menuitem', { name: 'Nova busca' }));
  const dialog = await screen.findByRole('dialog', { name: 'Nova busca' });
  fireEvent.input(within(dialog).getByLabelText('Nome da busca'), { target: { value: 'Casas' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
  await expect(screen.findByText('Busca salva.')).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Minhas buscas' }));
  await expect(screen.findByRole('menuitem', { name: 'Casas' })).resolves.toHaveAttribute(
    'href',
    `/groups/${groupId}?kind=house`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Remover' }));
  const confirm = await screen.findByRole('alertdialog', { name: 'Remover busca' });
  fireEvent.click(within(confirm).getByRole('button', { name: 'Confirmar' }));
  await expect(screen.findByText('Busca removida.')).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Minhas buscas' }));
  await expect(screen.findByText('Nenhuma busca salva ainda.')).resolves.toBeVisible();
});

test('tells when a search could not be saved or removed and lets the removal be dropped', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(worker.ports, owner, groupId, [sampleLot()], 'short.csv');
  await apiClient(worker.ports).post(`/api/groups/${groupId}/searches`, {
    name: 'Casas',
    query: 'kind=house',
  });
  const workerFetch = globalThis.fetch;
  vi.stubGlobal('fetch', async (input: string, options?: RequestInit) => {
    if (options?.method === 'POST' && input.includes('/searches')) {
      return Response.json({ problems: [] }, { status: 500 });
    }
    return workerFetch(input, options);
  });
  openApplication(`/groups/${groupId}`);
  fireEvent.click(await screen.findByRole('button', { name: 'Minhas buscas' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Remover' }));
  const confirm = await screen.findByRole('alertdialog', { name: 'Remover busca' });
  expect(confirm).toHaveTextContent('Tem certeza que deseja remover a busca Casas?');
  fireEvent.click(within(confirm).getByRole('button', { name: 'Cancelar' }));
  await dialogClosed();
  fireEvent.click(screen.getByRole('button', { name: 'Minhas buscas' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Remover' }));
  const again = await screen.findByRole('alertdialog', { name: 'Remover busca' });
  fireEvent.click(within(again).getByRole('button', { name: 'Confirmar' }));
  await expect(
    screen.findByText('Não deu para remover a busca. Tente de novo.'),
  ).resolves.toBeVisible();
  fireEvent.click(within(again).getByRole('button', { name: 'Cancelar' }));
  await dialogClosed();
  fireEvent.click(screen.getByRole('button', { name: 'Minhas buscas' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Nova busca' }));
  const dialog = await screen.findByRole('dialog', { name: 'Nova busca' });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
  fireEvent.input(within(dialog).getByLabelText('Nome da busca'), {
    target: { value: 'Terrenos' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
  await expect(
    screen.findByText('Não deu para salvar a busca. Tente de novo.'),
  ).resolves.toBeVisible();
  expect(within(dialog).getByLabelText('Nome da busca')).toHaveValue('Terrenos');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  await dialogClosed();
});

test('shows the missing page for a group the person cannot see', async () => {
  serveLocalWorker();
  openApplication('/groups/someone-else');
  await expect(
    screen.findByRole('heading', { name: 'Esta página não existe' }),
  ).resolves.toBeVisible();
});

test('opens the lots of the first group from the start page', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  window.localStorage.setItem('onboarding', 'finished');
  openApplication('/');
  await expect(screen.findByText(/Ainda não há lotes/u)).resolves.toBeVisible();
  expect(window.location.pathname).toBe(`/groups/${groupId}`);
});

test('draws the mini ruler of a lot with a complete scenario', async () => {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, 'first@example.test');
  openApplication(`/groups/${opportunity.groupId}`);
  await screen.findByRole('link', { name: /^Apartamento/u });
  const ruler = document.querySelector('svg[data-size="small"]');
  expect(ruler?.querySelectorAll('rect')).toHaveLength(RULER_PART_COUNT);
  expect(ruler?.querySelectorAll('rect')[2]).toHaveAttribute('data-tone', 'success');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('shows in the feed whether the CAIXA list could be downloaded', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  await apiClient(worker.ports).post(`/api/groups/${groupId}/search`, { states: ['SE', 'AL'] });
  await runDailyJob({
    ...worker.ports,
    listProbe: {
      check: async (state) => ({ isAvailable: state === 'SE', status: REFUSED_STATUS }),
    },
  });
  openApplication(`/groups/${groupId}`);
  fireEvent.click(await screen.findByRole('button', { name: 'O que mudou' }));
  const feed = await screen.findByRole('dialog', { name: 'O que mudou' });
  await waitFor(() => {
    expect(feed).toHaveTextContent('Testou o download automático da lista da CAIXA');
  });
  expect(feed).toHaveTextContent('A lista pode ser baixada sem upload');
  expect(feed).toHaveTextContent(
    'A CAIXA recusou o download. Continue enviando o arquivo manualmente (403)',
  );
});

test('filters the lots by a price range and shows the chosen values', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(
    worker.ports,
    owner,
    groupId,
    [
      sampleLot({ priceInCents: CHEAP_PRICE_IN_CENTS, sourceIdentifier: 'cheap' }),
      sampleLot({ priceInCents: DEAR_PRICE_IN_CENTS, sourceIdentifier: 'dear' }),
    ],
    'range.csv',
  );
  openApplication(`/groups/${groupId}`);
  fireEvent.click(await screen.findByRole('button', { name: 'Filtros' }));
  const highest = await screen.findByRole('slider', { name: 'Preço máximo' });
  expect(highest).toHaveValue(String(DEAR_PRICE_IN_CENTS));
  slide('Preço máximo', RANGE_TOP_IN_CENTS);
  expect(screen.getByText(/R\$\s50\.000 a R\$\s100\.000/u)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Filtrar' }));
  await waitFor(() => {
    expect(window.location.search).toBe('?maximumPrice=100000');
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('shows the CAIXA photo of a lot, hides it when it fails, and links the map', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(
    worker.ports,
    owner,
    groupId,
    [sampleLot({ photoLink: PHOTO_LINK })],
    'photo.csv',
  );
  openApplication(`/groups/${groupId}`);
  const photo = await screen.findByAltText(/^Foto da CAIXA de Apartamento/u);
  const [photographed] = await worker.ports.opportunities.forGroup(groupId);
  expect(photo).toHaveAttribute('src', lotPhotoPath(photographed?.id ?? '', 0));
  fireEvent.error(photo);
  expect(screen.queryByAltText(/^Foto da CAIXA de/u)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Cards' }));
  const cardPhoto = await screen.findByAltText(/^Foto da CAIXA de Apartamento/u);
  expect(cardPhoto.closest('li')).not.toBeNull();
  fireEvent.error(cardPhoto);
  expect(screen.queryByAltText(/^Foto da CAIXA de/u)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Tabela' }));
  fireEvent.click(screen.getByRole('link', { name: /^Apartamento/u }));
  const map = await screen.findByRole('link', { name: /^Rua Exemplo/u });
  expect(map.getAttribute('href')).toMatch(
    /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Rua%20Exemplo/u,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

class ReachedObserver {
  private readonly callback: ObserverCallback;

  public constructor(callback: ObserverCallback) {
    this.callback = callback;
  }

  public observe(): void {
    this.callback([{ isIntersecting: true }]);
  }

  public unobserve(): number {
    return this.callback.length;
  }
}

type ObserverCallback = (entries: readonly ObserverEntry[]) => void;

type ObserverEntry = {
  isIntersecting: boolean;
};

function lotRows(): readonly HTMLElement[] {
  const [, body] = screen.getAllByRole('rowgroup');
  return body == null ? [] : within(body).getAllByRole('row');
}

test('hides the group target from a partner, who cannot change the assumptions', async () => {
  const worker = serveLocalWorker(undefined, 'partner@example.test');
  const groupPath = await newGroupPath(apiClient(worker.ports));
  await joinGroup(worker.ports, groupPath, 'partner@example.test');
  const groupId = groupPath.replace('/api/groups/', '');
  await newLot(worker, groupId);
  openApplication(`/groups/${groupId}`);
  await expect(screen.findByRole('heading', { level: 1, name: 'Lotes' })).resolves.toBeVisible();
  expect(screen.queryByRole('button', { name: copy.groupTarget })).toBeNull();
  openApplication(`/groups/${groupId}/pipeline`);
  await expect(screen.findByText(copy.pipelinePaused)).resolves.toBeVisible();
  expect(screen.queryByRole('button', { name: copy.groupTarget })).toBeNull();
});
