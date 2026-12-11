import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { CreatedLot } from '#source/contract/api.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption, dialogClosed, openDialog } from '#tests/client/controls.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { panelSection } from '#tests/client/sections.ts';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client.ts';

const PRICE_IN_CENTS = 9_000_000;
const PENDING_ITEM_COUNT = 2;
const READING_TITLE = 'Registrar o que a matrícula e o edital dizem';

async function openNewLot(): Promise<string> {
  const worker = serveLocalWorker();
  const client = apiClient(worker.ports);
  const groupPath = await newGroupPath(client);
  const created = await jsonOf<CreatedLot>(
    client.post(`${groupPath}/opportunities`, {
      address: 'Rua A, 1',
      city: 'Aracaju',
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'se',
    }),
  );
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
  const facts = section('Dados do lote e suas evidências');
  fireEvent.click(within(facts).getByRole('button', { name: new RegExp(`^${label}`, 'u') }));
  return screen.findByRole('dialog', { name: label });
}

async function saveFact(form: HTMLElement): Promise<void> {
  fireEvent.click(within(form).getByRole('button', { name: 'Salvar' }));
  await dialogClosed();
}

function factRow(label: string): HTMLElement {
  return within(section('Dados do lote e suas evidências')).getByRole('button', {
    name: new RegExp(`^${label}`, 'u'),
  });
}

test('records a value of the lot with its evidence and keeps its history', async () => {
  await openNewLot();
  const price = await openFact('Preço');
  type(within(price).getByLabelText('Valor (R$)'), 'abc');
  expect(within(price).getByLabelText('Valor (R$)')).toHaveValue('');
  type(within(price).getByLabelText('Valor (R$)'), '1,2,3');
  expect(within(price).getByLabelText('Valor (R$)')).toHaveValue('1,23');
  type(within(price).getByLabelText('Valor (R$)'), ',');
  fireEvent.click(within(price).getByRole('button', { name: 'Salvar' }));
  await expect(within(price).findByRole('alert')).resolves.toHaveTextContent(
    'Esse tipo de valor não serve para este dado.',
  );
  type(within(price).getByLabelText('Valor (R$)'), '95000,00');
  expect(within(price).getByLabelText('Valor (R$)')).toHaveValue('95.000,00');
  await chooseOption(within(price).getByLabelText('Evidência'), 'Confirmado');
  type(within(price).getByLabelText('Fonte'), 'Edital');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  await saveFact(price);
  await waitFor(() => {
    expect(factRow('Preço')).toHaveTextContent('R$ 95.000,00');
  });
  expect(factRow('Preço')).toHaveTextContent('Confirmado · Edital');
  const history = await openFact('Preço');
  expect(history).toHaveTextContent('Todas as versões deste valor');
  expect(history).toHaveTextContent('R$ 90.000,00 · Informado');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records the bathrooms, the floor, and the elevator of a lot', async () => {
  await openNewLot();
  const elevator = await openFact('Elevador');
  await chooseOption(within(elevator).getByLabelText('Valor'), 'Sim');
  await chooseOption(within(elevator).getByLabelText('Evidência'), 'Confirmado');
  type(within(elevator).getByLabelText('Fonte'), 'Visita');
  await saveFact(elevator);
  await waitFor(() => {
    expect(factRow('Elevador')).toHaveTextContent('Sim');
  });
  const elevatorAbsent = await openFact('Elevador');
  await chooseOption(within(elevatorAbsent).getByLabelText('Valor'), 'Não');
  type(within(elevatorAbsent).getByLabelText('Fonte'), 'Visita');
  await saveFact(elevatorAbsent);
  await waitFor(() => {
    expect(factRow('Elevador')).toHaveTextContent('Não');
  });
  const saleType = await openFact('Modalidade de venda');
  await chooseOption(within(saleType).getByLabelText('Valor'), 'Venda direta');
  await chooseOption(within(saleType).getByLabelText('Evidência'), 'Confirmado');
  type(within(saleType).getByLabelText('Fonte'), 'Edital');
  await saveFact(saleType);
  await waitFor(() => {
    expect(factRow('Modalidade de venda')).toHaveTextContent('Venda direta');
  });
  const floor = await openFact('Andar');
  type(within(floor).getByLabelText('Valor'), '0');
  await chooseOption(within(floor).getByLabelText('Evidência'), 'Confirmado');
  type(within(floor).getByLabelText('Fonte'), 'Matrícula');
  await saveFact(floor);
  await waitFor(() => {
    expect(factRow('Andar')).toHaveTextContent('Térreo');
  });
  const bathrooms = await openFact('Banheiros');
  type(within(bathrooms).getByLabelText('Valor'), '2,5');
  expect(within(bathrooms).getByLabelText('Valor')).toHaveValue('25');
  type(within(bathrooms).getByLabelText('Valor'), '2');
  await chooseOption(within(bathrooms).getByLabelText('Evidência'), 'Confirmado');
  type(within(bathrooms).getByLabelText('Fonte'), 'Fotos');
  await saveFact(bathrooms);
  await waitFor(() => {
    expect(factRow('Banheiros')).toHaveTextContent('2');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('saves the sale terms and lists their versions', async () => {
  await openNewLot();
  expect(screen.getByText('Sem data de leilão')).toBeVisible();
  const terms = await openDialog(section('Condições de venda'), 'Alterar condições de venda');
  type(within(terms).getByLabelText('Leiloeiro'), 'Leilões Sergipe');
  type(within(terms).getByLabelText('Data da praça 1'), '2027-01-10');
  type(within(terms).getAllByLabelText('Horário da praça').at(0) ?? terms, '10:00');
  type(within(terms).getAllByLabelText('Lance mínimo (R$)').at(0) ?? terms, '1,2,3');
  expect(within(terms).getAllByLabelText('Lance mínimo (R$)').at(0)).toHaveValue('1,23');
  type(within(terms).getAllByLabelText('Lance mínimo (R$)').at(0) ?? terms, '80.000,00');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(terms).getByRole('button', { name: 'Salvar' }));
  await dialogClosed();
  await waitFor(() => {
    expect(section('Condições de venda')).toHaveTextContent(
      'Todas as versões das condições de venda',
    );
  });
  expect(section('Condições de venda')).toHaveTextContent('Leilões Sergipe');
  expect(screen.getByText('1ª praça · 10/01 · faltam 32 dias')).toHaveAttribute(
    'data-tone',
    'warning',
  );
  expect(section('Condições de venda')).toHaveTextContent('R$ 80.000,00');
  expect(section('Condições de venda')).toHaveTextContent('10 de jan. de 2027 às 10:00');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('saves the links of the documents and answers the checklist', async () => {
  await openNewLot();
  fireEvent.click(within(section('Documentos')).getByRole('button', { name: /^Link do edital/u }));
  const documents = await screen.findByRole('dialog', { name: 'Editar links' });
  type(within(documents).getByLabelText('Link do edital'), 'https://example.test/edital.pdf');
  fireEvent.click(within(documents).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(
      within(section('Documentos')).getByRole('link', { name: 'Link do edital' }),
    ).toHaveAttribute('href', 'https://example.test/edital.pdf');
  });
  const checklist = section('Checklist de diligência');
  const [first] = within(checklist).getAllByRole('listitem');
  const trigger = within(first ?? checklist).getByRole('button');
  fireEvent.click(trigger);
  const item = await screen.findByRole('dialog');
  await chooseOption(within(item).getByLabelText('Situação'), 'Com problema');
  type(within(item).getByLabelText('Observação'), 'Ver com o advogado');
  fireEvent.click(within(item).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Checklist de diligência')).toHaveTextContent('Ver com o advogado');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records a debt the buyer pays and removes it', async () => {
  await openNewLot();
  fireEvent.click(within(section('Dívidas')).getByRole('button', { name: 'Registrar dívida' }));
  const dialog = await screen.findByRole('dialog', { name: 'Registrar dívida' });
  expect(within(dialog).queryByLabelText('Qual é a dívida')).toBeNull();
  await chooseOption(within(dialog).getByLabelText('Tipo de dívida'), 'Outra');
  type(within(dialog).getByLabelText('Qual é a dívida'), 'Taxa de lixo');
  type(within(dialog).getByLabelText('Ano do exercício'), 'dois mil');
  expect(within(dialog).getByLabelText('Ano do exercício')).toHaveValue('');
  type(within(dialog).getByLabelText('Ano do exercício'), '20250');
  type(within(dialog).getByLabelText('Valor principal (R$)'), '1.000,00');
  type(within(dialog).getByLabelText('Data da consulta'), '2026-12-01');
  type(within(dialog).getByLabelText('Link'), 'https://prefeitura.example.test/iptu');
  await chooseOption(within(dialog).getByLabelText(/^Quem paga/u), 'O comprador');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
  await expect(within(dialog).findByRole('alert')).resolves.toHaveTextContent(
    'Digite um ano válido para a dívida.',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type(within(dialog).getByLabelText('Ano do exercício'), '2025');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Dívidas')).toHaveTextContent('Dívidas que o comprador paga: R$ 1.000,00');
  });
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Registrar dívida' })).toBeNull();
  });
  expect(section('Dívidas')).toHaveTextContent(
    'Chance de ficar com o comprador: alta, o edital põe a dívida no comprador.',
  );
  fireEvent.click(within(section('Dívidas')).getByRole('button', { name: 'Remover' }));
  await waitFor(() => {
    expect(section('Dívidas')).toHaveTextContent('Nenhuma dívida registrada ainda.');
  });
});

test('records a professional review of the assumptions it covers', async () => {
  await openNewLot();
  const reviews = await openDialog(
    section('Revisões profissionais'),
    'Registrar uma revisão profissional',
  );
  type(within(reviews).getByLabelText('Nome do profissional'), 'Dra. Lima');
  type(within(reviews).getByLabelText('Número de registro'), 'OAB 123');
  type(within(reviews).getByLabelText('Data da revisão'), '2026-12-05');
  type(within(reviews).getByLabelText('Escopo e conclusão'), 'Matrícula sem ônus');
  const [firstSubject] = within(reviews).getAllByRole('checkbox');
  fireEvent.click(firstSubject ?? reviews);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(reviews).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Revisões profissionais')).toHaveTextContent('Dra. Lima (OAB 123)');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('reads the record text, saves the reading, and lists its alerts', async () => {
  await openNewLot();
  const panel = section('Matrícula e edital');
  expect(panel).toHaveTextContent('Nenhum alerta com o que foi registrado');
  expect(panel).toHaveTextContent('Risco geral: Baixo.');
  const reading = await openDialog(panel, READING_TITLE);
  fireEvent.input(within(reading).getByLabelText('Texto da matrícula'), {
    target: {
      value:
        'R.2 Hipoteca em favor do banco. Av.3 Penhora do imóvel. Av.4 Penhora do imóvel. Av.5 Cancelamento da penhora da Av.3. R.6 Usufruto vitalício. Imóvel foreiro à União.',
    },
  });
  fireEvent.click(within(reading).getByRole('button', { name: 'Marcar pelo texto' }));
  expect(within(reading).getByRole('checkbox', { name: 'Hipoteca' })).toBeChecked();
  expect(within(reading).getByRole('checkbox', { name: 'Usufruto' })).toBeChecked();
  expect(within(reading).getByRole('checkbox', { name: 'Usucapião' })).not.toBeChecked();
  expect(
    within(reading).getByRole('checkbox', {
      name: 'Imóvel foreiro (aforamento ou terreno de marinha)',
    }),
  ).toBeChecked();
  await chooseOption(
    within(reading).getByLabelText('Extrajudicial: o devedor foi intimado para purgar a mora?'),
    'Sim',
  );
  expect(within(reading).getByLabelText('Penhoras na matrícula')).toHaveValue('1');
  await chooseOption(within(reading).getByLabelText('O que vai a leilão'), 'Parte ideal');
  await chooseOption(within(reading).getByLabelText('O credor da hipoteca foi intimado?'), 'Não');
  type(within(reading).getByLabelText('Fonte'), 'Matrícula de 2026');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(reading).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Matrícula e edital')).toHaveTextContent('Parte ideal:');
  });
  const saved = section('Matrícula e edital');
  expect(saved).toHaveTextContent('Hipoteca sem a intimação do credor confirmada');
  expect(saved).toHaveTextContent('Usufruto: quem tem o direito');
  expect(saved.querySelector('[data-tone="danger"]')).not.toBeNull();
  expect(saved).toHaveTextContent('Risco geral: Alto.');
  expect(saved).toHaveTextContent('Imóvel foreiro: a transferência paga laudêmio');
  const again = await openDialog(saved, READING_TITLE);
  expect(
    within(again).getByLabelText('Extrajudicial: o devedor foi intimado para purgar a mora?'),
  ).toHaveTextContent('Sim');
  type(within(again).getByLabelText('Penhoras na matrícula'), 'duas');
  expect(within(again).getByLabelText('Penhoras na matrícula')).toHaveValue('');
  type(within(again).getByLabelText('Penhoras na matrícula'), '99999999999999999999');
  fireEvent.click(within(again).getByRole('button', { name: 'Salvar' }));
  await expect(within(again).findByRole('alert')).resolves.toHaveTextContent(
    'Confira o que vai a leilão',
  );
});

test('sums up the property and sends each pending item to Conferir', async () => {
  const scroll = vi.fn<() => void>();
  Element.prototype.scrollIntoView = scroll;
  await openNewLot();
  const summary = section('Resumo do imóvel');
  expect(
    within(summary).getByText('Lance mínimo').closest('dt')?.nextElementSibling,
  ).toHaveTextContent('R$ 90.000,00');
  expect(within(summary).getByText('Quartos').closest('dt')?.nextElementSibling).toHaveTextContent(
    '-',
  );
  expect(within(summary).getByText('Elevador').closest('dt')?.nextElementSibling).toHaveTextContent(
    '-',
  );
  const pending = section('Pendências');
  expect(pending).toHaveTextContent('links faltando');
  expect(screen.queryByRole('heading', { level: 2, name: 'Documentos' })).toBeNull();
  fireEvent.click(within(pending).getByRole('button', { name: /links faltando/u }));
  await expect(
    screen.findByRole('heading', { level: 2, name: 'Documentos' }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('tab', { name: 'Conferir' })).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(screen.getByRole('tab', { name: 'Decidir' }));
  fireEvent.click(within(section('Pendências')).getByRole('button', { name: /dados faltando/u }));
  await expect(
    screen.findByRole('heading', { level: 2, name: 'Dados do lote e suas evidências' }),
  ).resolves.toBeVisible();
  await waitFor(() => {
    expect(scroll).toHaveBeenCalledTimes(PENDING_ITEM_COUNT);
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
