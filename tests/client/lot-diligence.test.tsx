import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { CreatedLot } from '#source/contract/api';
import { copy, lotFieldLabel, recordFlagLabel, saleTypeLabel } from '#source/client/copy';
import { SaleType } from '#source/domain/diligence';
import { LotField } from '#source/domain/lot';
import { RecordFlag } from '#source/domain/record-reading';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  dialogClosed,
  loadedDialog,
  openDialog,
  shownDialog,
} from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { panelSection } from '#tests/client/sections';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client';
import { fakeCompany, fakeSource, sampleCity, sampleStreetAddress } from '#tests/support/fake';

const PRICE_IN_CENTS = 9_000_000;
const PENDING_ITEM_COUNT = 2;
const READING_TITLE = copy.reading.change;
const AUCTIONEER = fakeCompany();
const PRICE_SOURCE = fakeSource();

async function openNewLot(): Promise<string> {
  const worker = serveLocalWorker();
  const client = apiClient(worker.ports);
  const groupPath = await newGroupPath(client);
  const created = await jsonOf<CreatedLot>(
    client.post(`${groupPath}/opportunities`, {
      address: sampleStreetAddress,
      city: sampleCity,
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  await import('#source/client/features/lot/lot-screen');
  openApplication(`/opportunities/${created.opportunity.id}`);
  await screen.findByRole('heading', { level: 1 });
  return created.opportunity.id;
}

function section(name: string): HTMLElement {
  return panelSection(name);
}

function type(field: HTMLElement, value: string): void {
  fireEvent.input(field, { target: { value } });
}

async function openFact(label: string): Promise<HTMLElement> {
  const facts = section(copy.lot.facts);
  fireEvent.click(within(facts).getByRole('button', { name: new RegExp(`^${label}`, 'u') }));
  return screen.findByRole('dialog', { name: label });
}

async function saveFact(form: HTMLElement): Promise<void> {
  fireEvent.click(within(form).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
}

function factRow(label: string): HTMLElement {
  return within(section(copy.lot.facts)).getByRole('button', {
    name: new RegExp(`^${label}`, 'u'),
  });
}

test('records a value of the lot with its evidence and keeps its history', async () => {
  await openNewLot();
  const price = await openFact(copy.filter.price);
  type(within(price).getByLabelText('Valor (R$)'), 'abc');
  expect(within(price).getByLabelText('Valor (R$)')).toHaveValue('');
  type(within(price).getByLabelText('Valor (R$)'), '1,2,3');
  expect(within(price).getByLabelText('Valor (R$)')).toHaveValue('1,23');
  type(within(price).getByLabelText('Valor (R$)'), ',');
  fireEvent.click(within(price).getByRole('button', { name: copy.action.save }));
  await expect(within(price).findByRole('alert')).resolves.toHaveTextContent(
    'Esse tipo de valor não serve para este dado.',
  );
  type(within(price).getByLabelText('Valor (R$)'), '95000,00');
  expect(within(price).getByLabelText('Valor (R$)')).toHaveValue('95.000,00');
  await chooseOption(
    within(price).getByLabelText(copy.review.evidence),
    copy.onboarding.classConfirmed,
  );
  type(within(price).getByLabelText(copy.lot.source), PRICE_SOURCE);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  await saveFact(price);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.PRICE))).toHaveTextContent('R$ 95.000,00');
  });
  expect(factRow(lotFieldLabel(LotField.PRICE))).toHaveTextContent(`Confirmado · ${PRICE_SOURCE}`);
  const history = await openFact(copy.filter.price);
  expect(history).toHaveTextContent(copy.common.fieldHistory);
  expect(history).toHaveTextContent('R$ 90.000,00 · Informado');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records whether the building of a lot has an elevator', async () => {
  await openNewLot();
  const elevator = await openFact('Elevador');
  await chooseOption(within(elevator).getByLabelText(copy.common.value), copy.decision.answerFor);
  await chooseOption(
    within(elevator).getByLabelText(copy.review.evidence),
    copy.onboarding.classConfirmed,
  );
  type(within(elevator).getByLabelText(copy.lot.source), fakeSource());
  await saveFact(elevator);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.ELEVATOR))).toHaveTextContent(copy.decision.answerFor);
  });
  const elevatorAbsent = await openFact('Elevador');
  await chooseOption(
    within(elevatorAbsent).getByLabelText(copy.common.value),
    copy.decision.answerAgainst,
  );
  type(within(elevatorAbsent).getByLabelText(copy.lot.source), fakeSource());
  await saveFact(elevatorAbsent);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.ELEVATOR))).toHaveTextContent(
      copy.decision.answerAgainst,
    );
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records the sale type of a lot', async () => {
  await openNewLot();
  const saleType = await openFact(copy.saleTerms.type);
  await chooseOption(within(saleType).getByLabelText(copy.common.value), 'Venda direta');
  await chooseOption(
    within(saleType).getByLabelText(copy.review.evidence),
    copy.onboarding.classConfirmed,
  );
  type(within(saleType).getByLabelText(copy.lot.source), fakeSource());
  await saveFact(saleType);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.SALE_TYPE))).toHaveTextContent(
      saleTypeLabel(SaleType.DIRECT_SALE),
    );
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records the floor of a lot', async () => {
  await openNewLot();
  const floor = await openFact(copy.property.floor);
  type(within(floor).getByLabelText(copy.common.value), '0');
  await chooseOption(
    within(floor).getByLabelText(copy.review.evidence),
    copy.onboarding.classConfirmed,
  );
  type(within(floor).getByLabelText(copy.lot.source), fakeSource());
  await saveFact(floor);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.FLOOR))).toHaveTextContent(copy.property.groundFloor);
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records the bathrooms of a lot', async () => {
  await openNewLot();
  const bathrooms = await openFact(copy.filter.bathrooms);
  type(within(bathrooms).getByLabelText(copy.common.value), '2,5');
  expect(within(bathrooms).getByLabelText(copy.common.value)).toHaveValue('25');
  type(within(bathrooms).getByLabelText(copy.common.value), '2');
  await chooseOption(
    within(bathrooms).getByLabelText(copy.review.evidence),
    copy.onboarding.classConfirmed,
  );
  type(within(bathrooms).getByLabelText(copy.lot.source), fakeSource());
  await saveFact(bathrooms);
  await waitFor(() => {
    expect(factRow(lotFieldLabel(LotField.BATHROOMS))).toHaveTextContent('2');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('saves the sale terms and lists their versions', async () => {
  await openNewLot();
  expect(screen.getByText(copy.auction.datesPending)).toBeVisible();
  const terms = await openDialog(section(copy.saleTerms.title), copy.saleTerms.change);
  type(within(terms).getByLabelText(copy.auction.auctioneer), AUCTIONEER);
  type(within(terms).getByLabelText('Data da praça 1'), '2027-01-10');
  type(within(terms).getAllByLabelText(copy.auction.stageTime).at(0) ?? terms, '10:00');
  type(within(terms).getAllByLabelText('Lance mínimo (R$)').at(0) ?? terms, '1,2,3');
  expect(within(terms).getAllByLabelText('Lance mínimo (R$)').at(0)).toHaveValue('1,23');
  type(within(terms).getAllByLabelText('Lance mínimo (R$)').at(0) ?? terms, '80.000,00');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(terms).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(section(copy.saleTerms.title)).toHaveTextContent(copy.saleTerms.history);
  });
  expect(section(copy.saleTerms.title)).toHaveTextContent(AUCTIONEER);
  expect(screen.getByText('1ª praça · 10/01 · faltam 32 dias')).toHaveAttribute(
    'data-tone',
    'warning',
  );
  expect(section(copy.saleTerms.title)).toHaveTextContent('R$ 80.000,00');
  expect(section(copy.saleTerms.title)).toHaveTextContent('10 de jan. de 2027 às 10:00');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('saves the links of the documents and answers the checklist', async () => {
  await openNewLot();
  fireEvent.click(
    within(section(copy.common.documents)).getByRole('button', { name: /^Link do edital/u }),
  );
  const documents = await loadedDialog(
    await screen.findByRole('dialog', { name: copy.lot.editLinks }),
  );
  type(
    within(documents).getByLabelText(copy.reading.noticeLink),
    'https://example.test/edital.pdf',
  );
  fireEvent.click(within(documents).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(
      within(section(copy.common.documents)).getByRole('link', { name: copy.reading.noticeLink }),
    ).toHaveAttribute('href', 'https://example.test/edital.pdf');
  });
  const checklist = section(copy.checklist.title);
  const [first] = within(checklist).getAllByRole('listitem');
  const trigger = within(first ?? checklist).getByRole('button');
  fireEvent.click(trigger);
  const item = await shownDialog();
  await chooseOption(within(item).getByLabelText(copy.bid.progressStatus), 'Com problema');
  type(within(item).getByLabelText(copy.common.note), 'Ver com o advogado');
  fireEvent.click(within(item).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(section(copy.checklist.title)).toHaveTextContent('Ver com o advogado');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records a debt the buyer pays and removes it', async () => {
  await openNewLot();
  fireEvent.click(within(section(copy.debt.title)).getByRole('button', { name: copy.debt.add }));
  const dialog = await loadedDialog(await screen.findByRole('dialog', { name: copy.debt.add }));
  expect(within(dialog).queryByLabelText(copy.debt.otherWhat)).toBeNull();
  await chooseOption(within(dialog).getByLabelText(copy.debt.kind), 'Outra');
  type(within(dialog).getByLabelText(copy.debt.otherWhat), 'Taxa de lixo');
  type(within(dialog).getByLabelText(copy.debt.year), 'dois mil');
  expect(within(dialog).getByLabelText(copy.debt.year)).toHaveValue('');
  type(within(dialog).getByLabelText(copy.debt.year), '20250');
  type(within(dialog).getByLabelText('Valor principal (R$)'), '1.000,00');
  type(within(dialog).getByLabelText(copy.common.referenceDate), '2026-12-01');
  type(within(dialog).getByLabelText(copy.debt.link), 'https://prefeitura.example.test/iptu');
  await chooseOption(within(dialog).getByLabelText(/^Quem paga/u), 'O comprador');
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(within(dialog).findByRole('alert')).resolves.toHaveTextContent(
    'Digite um ano válido para a dívida.',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type(within(dialog).getByLabelText(copy.debt.year), '2025');
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(section(copy.debt.title)).toHaveTextContent('Dívidas que o comprador paga: R$ 1.000,00');
  });
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: copy.debt.add })).toBeNull();
  });
  expect(section(copy.debt.title)).toHaveTextContent(
    'Chance de ficar com o comprador: alta, o edital põe a dívida no comprador.',
  );
  fireEvent.click(
    within(section(copy.debt.title)).getByRole('button', { name: copy.action.remove }),
  );
  await waitFor(() => {
    expect(section(copy.debt.title)).toHaveTextContent(copy.debt.empty);
  });
});

test('records a professional review of the assumptions it covers', async () => {
  await openNewLot();
  const reviews = await openDialog(section(copy.review.title), copy.review.add);
  type(within(reviews).getByLabelText(copy.review.professionalName), 'Dra. Lima');
  type(within(reviews).getByLabelText(copy.reading.registrationNumber), 'OAB 123');
  type(within(reviews).getByLabelText(copy.review.reviewedOn), '2026-12-05');
  type(within(reviews).getByLabelText(copy.review.scope), 'Matrícula sem ônus');
  const [firstSubject] = within(reviews).getAllByRole('checkbox');
  fireEvent.click(firstSubject ?? reviews);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(reviews).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(section(copy.review.title)).toHaveTextContent('Dra. Lima (OAB 123)');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('reads the record text, saves the reading, and lists its alerts', async () => {
  await openNewLot();
  const panel = section(copy.reading.recordTitle);
  expect(panel).toHaveTextContent('Nenhum alerta com o que foi registrado');
  expect(panel).toHaveTextContent('Risco geral: Baixo.');
  const reading = await openDialog(panel, READING_TITLE);
  fireEvent.input(within(reading).getByLabelText(copy.reading.recordText), {
    target: {
      value:
        'R.2 Hipoteca em favor do banco. Av.3 Penhora do imóvel. Av.4 Penhora do imóvel. Av.5 Cancelamento da penhora da Av.3. R.6 Usufruto vitalício. Imóvel foreiro à União.',
    },
  });
  fireEvent.click(within(reading).getByRole('button', { name: copy.reading.markFromText }));
  expect(
    within(reading).getByRole('checkbox', { name: recordFlagLabel(RecordFlag.MORTGAGE) }),
  ).toBeChecked();
  expect(
    within(reading).getByRole('checkbox', { name: recordFlagLabel(RecordFlag.USUFRUCT) }),
  ).toBeChecked();
  expect(
    within(reading).getByRole('checkbox', { name: recordFlagLabel(RecordFlag.ADVERSE_POSSESSION) }),
  ).not.toBeChecked();
  expect(
    within(reading).getByRole('checkbox', {
      name: recordFlagLabel(RecordFlag.FOREIRO),
    }),
  ).toBeChecked();
  await chooseOption(
    within(reading).getByLabelText(copy.checklist.debtorNotified),
    copy.decision.answerFor,
  );
  expect(within(reading).getByLabelText(copy.reading.attachmentCount)).toHaveValue('1');
  await chooseOption(within(reading).getByLabelText(copy.reading.saleObject), 'Parte ideal');
  await chooseOption(
    within(reading).getByLabelText(copy.checklist.mortgageCreditorNotified),
    copy.decision.answerAgainst,
  );
  type(within(reading).getByLabelText(copy.lot.source), 'Matrícula de 2026');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(reading).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(section(copy.reading.recordTitle)).toHaveTextContent('Parte ideal:');
  });
  const saved = section(copy.reading.recordTitle);
  expect(saved).toHaveTextContent('Hipoteca sem a intimação do credor confirmada');
  expect(saved).toHaveTextContent('Usufruto: quem tem o direito');
  expect(saved.querySelector('[data-tone="danger"]')).not.toBeNull();
  expect(saved).toHaveTextContent('Risco geral: Alto.');
  expect(saved).toHaveTextContent('Imóvel foreiro: a transferência paga laudêmio');
  const again = await openDialog(saved, READING_TITLE);
  expect(within(again).getByLabelText(copy.checklist.debtorNotified)).toHaveTextContent(
    copy.decision.answerFor,
  );
  type(within(again).getByLabelText(copy.reading.attachmentCount), 'duas');
  expect(within(again).getByLabelText(copy.reading.attachmentCount)).toHaveValue('');
  type(within(again).getByLabelText(copy.reading.attachmentCount), '99999999999999999999');
  fireEvent.click(within(again).getByRole('button', { name: copy.action.save }));
  await expect(within(again).findByRole('alert')).resolves.toHaveTextContent(
    'Confira o que vai a leilão',
  );
});

test('sums up the property and sends each pending item to Conferir', async () => {
  const scroll = vi.fn<() => void>();
  Element.prototype.scrollIntoView = scroll;
  await openNewLot();
  const summary = section(copy.lot.summary);
  expect(
    within(summary).getByText(copy.auction.minimumBid).closest('dt')?.nextElementSibling,
  ).toHaveTextContent('R$ 90.000,00');
  expect(
    within(summary).getByText(copy.filter.bedrooms).closest('dt')?.nextElementSibling,
  ).toHaveTextContent(copy.common.emptyCell);
  expect(
    within(summary).getByText(lotFieldLabel(LotField.ELEVATOR)).closest('dt')?.nextElementSibling,
  ).toHaveTextContent(copy.common.emptyCell);
  const pending = section(copy.task.pendingTitle);
  expect(pending).toHaveTextContent('links faltando');
  expect(screen.queryByRole('heading', { level: 2, name: copy.common.documents })).toBeNull();
  fireEvent.click(within(pending).getByRole('button', { name: /links faltando/u }));
  await expect(
    screen.findByRole('heading', { level: 2, name: copy.common.documents }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('tab', { name: copy.lot.tabCheck })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  fireEvent.click(screen.getByRole('tab', { name: copy.lot.tabDecide }));
  fireEvent.click(
    within(section(copy.task.pendingTitle)).getByRole('button', { name: /dados faltando/u }),
  );
  await expect(
    screen.findByRole('heading', { level: 2, name: copy.lot.facts }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(scroll).toHaveBeenCalledTimes(PENDING_ITEM_COUNT);
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
