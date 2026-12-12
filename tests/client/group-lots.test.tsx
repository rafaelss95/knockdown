import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { CreatedLot } from '#source/contract/api';
import { importLots } from '#source/application/list-import';
import { signIn } from '#source/application/people';
import { runDailyJob } from '#source/application/pipeline-automation';
import {
  activityLabel,
  archivedDoneText,
  archiveText,
  archiveTitle,
  classifiedText,
  copy,
  lotActionsLabel,
  lotOrderLabel,
  notificationTitle,
  pipelineColumnLabel,
  propertyKindLabel,
} from '#source/client/copy';
import { importPath } from '#source/client/paths';
import { ActivityKind } from '#source/contract/shared';
import { LotOrder } from '#source/domain/list-order';
import { PropertyKind } from '#source/domain/lot';
import { PipelineColumn } from '#source/domain/pipeline';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  chooseSuggestion,
  dialogClosed,
  loadedDialog,
  openDialog,
  slide,
  toggleOptions,
} from '#tests/client/controls';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { apiClient, joinGroup, jsonOf, newGroupPath } from '#tests/support/api-client';
import { referenceDeal } from '#tests/support/deal-setup';
import {
  coastCity,
  sampleCity,
  sampleGroupName,
  sampleNeighborhood,
  sampleStreetAddress,
} from '#tests/support/fake';
import { sampleAddress, sampleLot, testPorts } from '#tests/support/ports';

const TYPED_LETTER_COUNT = 4;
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
const PHOTO_LINK = 'https://venda-imoveis.caixa.gov.br/fotos/F100000000000121.jpg';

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
      address: sampleStreetAddress,
      city: sampleCity,
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  return created.opportunity.id;
}

test('starts an empty group with the way to add a lot and an empty feed', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  openApplication(`/groups/${groupId}`);
  await expect(screen.findByRole('heading', { level: 1 })).resolves.toHaveTextContent(
    copy.lot.title,
  );
  expect(screen.getByRole('heading', { level: 2, name: sampleGroupName })).toBeVisible();
  expect(screen.getByText(/Ainda não há lotes/u)).toBeVisible();
  expect(within(appBar()).getByRole('link', { name: copy.lot.title })).toHaveAttribute(
    'href',
    `/groups/${groupId}`,
  );
  expect(document.title).toBe('Lotes · knockdown');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  const manual = await openDialog(document.body, copy.lot.add);
  expect(within(manual).getByText(/^Use quando o lote não vem da lista da CAIXA\./u)).toBeVisible();
  expect(within(manual).getByRole('button', { name: copy.action.save })).toBeEnabled();
  fireEvent.click(within(manual).getByRole('button', { name: copy.import.manualEntry }));
  fireEvent.input(within(manual).getByLabelText(copy.address.postalCode), {
    target: { value: '49000000' },
  });
  fireEvent.input(within(manual).getByLabelText(copy.address.street), {
    target: { value: 'Rua Nova' },
  });
  fireEvent.input(within(manual).getByLabelText(copy.address.number), { target: { value: '9' } });
  await chooseOption(within(manual).getByLabelText(copy.address.state), 'Tocantins');
  fireEvent.click(within(manual).getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', { level: 1, name: /Rua Nova|Apartamento/u }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('link', { name: /CEP 49000-000/u })).toBeVisible();
});

test('asks for the link when Salvar of the lot dialog is pressed early', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  openApplication(`/groups/${groupId}`);
  await screen.findByRole('heading', { level: 1, name: copy.lot.title });
  const manual = await openDialog(document.body, copy.lot.add);
  expect(within(manual).queryByLabelText(copy.address.street)).toBeNull();
  fireEvent.click(within(manual).getByRole('button', { name: copy.action.save }));
  await expect(within(manual).findByRole('alert')).resolves.toHaveTextContent(
    'Cole o link do lote ou escolha Registrar manualmente.',
  );
  expect(within(manual).queryByLabelText(copy.address.street)).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('lists each lot with its facts, its ruler, and a menu that classifies and archives it', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const opportunityId = await newLot(worker, groupId);
  openApplication(`/groups/${groupId}`);
  const title = await screen.findByRole('link', { name: propertyKindLabel(PropertyKind.HOUSE) });
  expect(title).toHaveAttribute('href', `/opportunities/${opportunityId}`);
  expect(screen.getByRole('columnheader', { name: copy.lot.description })).toBeVisible();
  const row = title.closest('tr') ?? document.body;
  expect(row).toHaveTextContent(`${sampleCity} · TO`);
  expect(row).toHaveTextContent('R$ 90.000,00');
  expect(row).toHaveTextContent('Em aberto · Descoberto');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  const menuName = lotActionsLabel(`Casa · ${sampleStreetAddress}`);
  fireEvent.click(within(row).getByRole('button', { name: menuName }));
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.pipeline.classify }));
  expect(
    screen.queryByRole('menuitem', { name: pipelineColumnLabel(PipelineColumn.DISCOVERED) }),
  ).toBeNull();
  fireEvent.click(
    await screen.findByRole('menuitem', { name: pipelineColumnLabel(PipelineColumn.IN_ANALYSIS) }),
  );
  await expect(
    screen.findByText(classifiedText(PipelineColumn.IN_ANALYSIS, 1)),
  ).resolves.toBeVisible();
  const refreshed = await screen.findByRole('button', { name: menuName });
  fireEvent.click(refreshed);
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.action.archive }));
  const confirm = await screen.findByRole('alertdialog', { name: archiveTitle(1) });
  expect(within(confirm).getByText(archiveText(1))).toBeVisible();
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(archivedDoneText(1))).resolves.toBeVisible();
  expect(worker.requests.filter((request) => request.startsWith('POST'))).toEqual([
    `POST /api/groups/${groupId}/classify`,
    `POST /api/groups/${groupId}/archive`,
  ]);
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
  expect(screen.queryByText(copy.lot.loadingMore)).toBeNull();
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
    screen.findByText(copy.lot.loadingMoreFailed, undefined, {
      timeout: NEXT_PAGE_TIMEOUT_IN_MILLISECONDS,
    }),
  ).resolves.toBeVisible();
  isFailing = false;
  fireEvent.click(screen.getByRole('button', { name: copy.action.tryAgain }));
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
  fireEvent.click(await screen.findByRole('button', { name: copy.filter.title }));
  const kinds = await screen.findByLabelText(copy.property.kind);
  expect(screen.getByRole('checkbox', { name: copy.filter.elevatorChip })).not.toBeChecked();
  await toggleOptions(kinds, ['Terreno']);
  expect(screen.queryByRole('checkbox', { name: copy.filter.elevatorChip })).toBeNull();
  expect(screen.queryByLabelText(copy.property.floor)).toBeNull();
  await toggleOptions(kinds, ['Terreno', 'Apartamento']);
  expect(screen.getByRole('checkbox', { name: copy.filter.elevatorChip })).not.toBeChecked();
  await toggleOptions(kinds, ['Casa', 'Terreno']);
  expect(kinds).toHaveTextContent('Apartamento, Casa, Terreno');
  await toggleOptions(kinds, ['Comercial']);
  expect(kinds).toHaveTextContent('Apartamento e mais 3');
  await toggleOptions(kinds, ['Casa', 'Terreno', 'Comercial']);
  slide(copy.filter.minimumDiscount, DISCOUNT_IN_BASIS_POINTS);
  expect(screen.getByText('30%')).toBeInTheDocument();
  await chooseOption(screen.getByLabelText(copy.filter.bedroomsMinimum), '2 ou mais');
  fireEvent.click(screen.getByRole('button', { name: copy.filter.apply }));
  await waitFor(() => {
    expect(window.location.search).toBe('?kind=apartment&minimumDiscount=30&bedrooms=2');
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  await chooseOption(
    screen.getByRole('combobox', { name: copy.filter.sort }),
    lotOrderLabel(LotOrder.DISCOUNT),
  );
  await waitFor(() => {
    expect(window.location.search).toBe(
      '?kind=apartment&minimumDiscount=30&bedrooms=2&order=discount',
    );
  });
  expect(screen.getByRole('combobox', { name: copy.filter.sort })).toHaveTextContent(
    'Ordenar por: maior desconto',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Filtros · 3' }));
  const kindChoice = await screen.findByLabelText(copy.property.kind);
  expect(kindChoice).toHaveTextContent(propertyKindLabel(PropertyKind.APARTMENT));
  await toggleOptions(kindChoice, ['Apartamento', 'Casa']);
  fireEvent.click(screen.getByRole('button', { name: copy.filter.apply }));
  await expect(screen.findByText(/Nenhum lote atende/u)).resolves.toBeVisible();
  expect(window.location.search).toBe('?kind=house&minimumDiscount=30&bedrooms=2&order=discount');
});

test('filters by state, city, a suggested neighborhood, garage, and floor and clears the search', async () => {
  const worker = serveLocalWorker({
    ...testPorts(),
    places: { address: async () => null, cities: async () => [sampleCity, coastCity] },
  });
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(worker.ports, owner, groupId, [sampleLot()], 'short.csv');
  openApplication(`/groups/${groupId}?city=${encoded(coastCity)}`);
  fireEvent.click(await screen.findByRole('button', { name: 'Filtros · 1' }));
  const sheet = await loadedDialog(await screen.findByRole('dialog', { name: copy.filter.title }));
  fireEvent.input(within(sheet).getByLabelText(copy.address.neighborhood), {
    target: { value: 'Centro' },
  });
  await chooseOption(within(sheet).getByLabelText(copy.address.state), 'Tocantins');
  expect(within(sheet).getByLabelText(copy.address.neighborhood)).toHaveValue('');
  await chooseOption(
    await within(sheet).findByRole('combobox', { name: copy.address.city }),
    sampleCity,
  );
  fireEvent.input(within(sheet).getByLabelText(copy.address.neighborhood), {
    target: { value: sampleNeighborhood.slice(0, TYPED_LETTER_COUNT).toLowerCase() },
  });
  await chooseSuggestion(
    within(sheet).getByLabelText(copy.address.neighborhood),
    sampleNeighborhood,
  );
  expect(within(sheet).getByLabelText(copy.address.neighborhood)).toHaveValue(sampleNeighborhood);
  await chooseOption(within(sheet).getByLabelText(copy.property.garage), '1 ou mais');
  fireEvent.input(within(sheet).getByLabelText(copy.property.floor), { target: { value: '2' } });
  fireEvent.click(within(sheet).getByRole('button', { name: copy.filter.apply }));
  await waitFor(() => {
    expect(window.location.search).toBe(
      `?state=TO&city=${encoded(sampleCity)}&neighborhood=${encoded(sampleNeighborhood)}&parking=1&floor=2`,
    );
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  expect(screen.getByRole('button', { name: 'Filtros · 5' })).toBeVisible();
  expect(screen.getByRole('searchbox', { name: copy.filter.search })).toHaveValue('');
  fireEvent.input(screen.getByRole('searchbox', { name: copy.filter.search }), {
    target: { value: ' 10000 ' },
  });
  fireEvent.click(screen.getByRole('button', { name: copy.filter.submit }));
  await waitFor(() => {
    expect(window.location.search).toBe(
      `?state=TO&city=${encoded(sampleCity)}&neighborhood=${encoded(sampleNeighborhood)}&search=10000&parking=1&floor=2`,
    );
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
  fireEvent.click(screen.getByRole('button', { name: copy.filter.clearSearch }));
  await waitFor(() => {
    expect(window.location.search).toBe(
      `?state=TO&city=${encoded(sampleCity)}&neighborhood=${encoded(sampleNeighborhood)}&parking=1&floor=2`,
    );
  });
  expect(screen.queryByRole('button', { name: copy.filter.clearSearch })).toBeNull();
});

test('says when the search finds no lot and clears only the search', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  const owner = await signIn(worker.ports, OWNER_EMAIL);
  await importLots(worker.ports, owner, groupId, [sampleLot()], 'short.csv');
  openApplication(`/groups/${groupId}?kind=apartment&search=inexistente`);
  await expect(
    screen.findByText('Nenhum lote encontrado para "inexistente"'),
  ).resolves.toBeVisible();
  expect(screen.getByText(copy.filter.emptySearchHelp)).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(screen.getByRole('link', { name: copy.filter.clearSearch }));
  await waitFor(() => {
    expect(window.location.search).toBe('?kind=apartment');
  });
  await waitFor(() => {
    expect(lotRows()).toHaveLength(1);
  });
});

test('undoes an automatic move from the notifications', async () => {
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
  fireEvent.click(
    await screen.findByRole('button', { name: new RegExp(`^${copy.notification.title}, `, 'u') }),
  );
  const sheet = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.notification.title }),
  );
  const undo = await within(sheet).findByRole('button', { name: copy.action.undo });
  expect(
    within(undo.closest('li') ?? document.body).getByText(
      notificationTitle(null, activityLabel(ActivityKind.CARD_MOVED)),
    ),
  ).toBeVisible();
  fireEvent.click(undo);
  await waitFor(() => {
    expect(within(sheet).queryByRole('button', { name: copy.action.undo })).toBeNull();
  });
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunity?.isHeld).toBe(true);
});

test('saves a search for the person on this device and removes it', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  await newLot(worker, groupId);
  openApplication(`/groups/${groupId}?kind=house`);
  fireEvent.click(await screen.findByRole('button', { name: copy.search.title }));
  await expect(screen.findByText(copy.search.empty)).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('menuitem', { name: copy.search.add }));
  const dialog = await loadedDialog(await screen.findByRole('dialog', { name: copy.search.add }));
  fireEvent.input(within(dialog).getByLabelText(copy.search.name), { target: { value: 'Casas' } });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(copy.search.saved)).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: copy.search.title }));
  await expect(screen.findByRole('menuitem', { name: 'Casas' })).resolves.toHaveAttribute(
    'href',
    `/groups/${groupId}?kind=house`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(screen.getByRole('menuitem', { name: copy.action.remove }));
  const confirm = await screen.findByRole('alertdialog', { name: copy.search.remove });
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(copy.search.removed)).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: copy.search.title }));
  await expect(screen.findByText(copy.search.empty)).resolves.toBeVisible();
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
  fireEvent.click(await screen.findByRole('button', { name: copy.search.title }));
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.action.remove }));
  const confirm = await screen.findByRole('alertdialog', { name: copy.search.remove });
  expect(confirm).toHaveTextContent('Tem certeza que deseja remover a busca Casas?');
  fireEvent.click(within(confirm).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
  fireEvent.click(screen.getByRole('button', { name: copy.search.title }));
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.action.remove }));
  const again = await screen.findByRole('alertdialog', { name: copy.search.remove });
  fireEvent.click(within(again).getByRole('button', { name: copy.action.confirm }));
  await expect(screen.findByText(copy.search.removeFailed)).resolves.toBeVisible();
  fireEvent.click(within(again).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
  fireEvent.click(screen.getByRole('button', { name: copy.search.title }));
  fireEvent.click(await screen.findByRole('menuitem', { name: copy.search.add }));
  const dialog = await loadedDialog(await screen.findByRole('dialog', { name: copy.search.add }));
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  fireEvent.input(within(dialog).getByLabelText(copy.search.name), {
    target: { value: 'Terrenos' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(screen.findByText(copy.search.saveFailed)).resolves.toBeVisible();
  expect(within(dialog).getByLabelText(copy.search.name)).toHaveValue('Terrenos');
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.cancel }));
  await dialogClosed();
});

test('shows the missing page for a group the person cannot see', async () => {
  serveLocalWorker();
  openApplication('/groups/someone-else');
  await expect(
    screen.findByRole('heading', { name: copy.app.missingPageTitle }),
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

test('shows on the imports page whether the CAIXA list could be downloaded', async () => {
  const worker = serveLocalWorker();
  const groupId = await newGroup(worker);
  await apiClient(worker.ports).post(`/api/groups/${groupId}/search`, { states: ['TO', 'PI'] });
  await runDailyJob({
    ...worker.ports,
    listProbe: {
      check: async (state) => ({ httpStatus: REFUSED_STATUS, isAvailable: state === 'TO' }),
    },
  });
  openApplication(importPath(groupId));
  const panel = await screen.findByRole('region', { name: copy.import.listDownload });
  await waitFor(() => {
    expect(panel).toHaveTextContent(copy.import.listRefused);
  });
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
  fireEvent.click(await screen.findByRole('button', { name: copy.filter.title }));
  const highest = await screen.findByRole('slider', { name: copy.filter.maximumPrice });
  expect(highest).toHaveValue(String(DEAR_PRICE_IN_CENTS));
  slide(copy.filter.maximumPrice, RANGE_TOP_IN_CENTS);
  expect(screen.getByText(/R\$\s50\.000 a R\$\s100\.000/u)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: copy.filter.apply }));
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
  expect(photo).toHaveAttribute('src', PHOTO_LINK);
  fireEvent.error(photo);
  expect(screen.queryByAltText(/^Foto da CAIXA de/u)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.view.cards }));
  const cardPhoto = await screen.findByAltText(/^Foto da CAIXA de Apartamento/u);
  expect(cardPhoto.closest('li')).not.toBeNull();
  fireEvent.error(cardPhoto);
  expect(screen.queryByAltText(/^Foto da CAIXA de/u)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.view.table }));
  fireEvent.click(screen.getByRole('link', { name: /^Apartamento/u }));
  const map = await screen.findByRole('link', {
    name: (name: string) => name.startsWith(sampleAddress),
  });
  expect(map.getAttribute('href')).toContain(
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sampleAddress)}`,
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

type ObserverEntry = { isIntersecting: boolean };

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
  await expect(
    screen.findByRole('heading', { level: 1, name: copy.lot.title }),
  ).resolves.toBeVisible();
  expect(screen.queryByRole('button', { name: copy.group.target })).toBeNull();
  openApplication(`/groups/${groupId}/pipeline`);
  await expect(screen.findByText(copy.pipeline.paused)).resolves.toBeVisible();
  expect(screen.queryByRole('button', { name: copy.group.target })).toBeNull();
});

function encoded(text: string): string {
  return new URLSearchParams({ text }).toString().slice('text='.length);
}
