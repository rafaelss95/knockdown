import { fireEvent, screen, waitFor, within } from '@solidjs/testing-library';
import { expect, test } from 'vitest';
import type { CreatedLot } from '#source/contract/api.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client.ts';

const PRICE_IN_CENTS = 9_000_000;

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
  return screen.getByRole('heading', { level: 2, name }).closest('section') ?? document.body;
}

function type(field: HTMLElement, value: string): void {
  fireEvent.input(field, { target: { value } });
}

test('records a value of the lot with its evidence and keeps its history', async () => {
  await openNewLot();
  const facts = section('Dados do lote e suas evidências');
  const price =
    within(facts)
      .getByText(/^Preço:/u)
      .closest('li') ?? facts;
  type(within(price).getByLabelText('Valor'), 'abc');
  fireEvent.click(within(price).getByRole('button', { name: 'Salvar' }));
  await expect(within(price).findByRole('alert')).resolves.toHaveTextContent(
    'Esse tipo de valor não serve para este dado.',
  );
  type(within(price).getByLabelText('Valor'), '95.000,00');
  fireEvent.change(within(price).getByLabelText('Evidência'), { target: { value: 'confirmed' } });
  type(within(price).getByLabelText('Fonte'), 'Edital');
  fireEvent.click(within(price).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Dados do lote e suas evidências')).toHaveTextContent(
      'Preço: R$ 95.000,00 · Confirmado · Edital',
    );
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records the bathrooms, the floor, and the elevator of a lot', async () => {
  await openNewLot();
  const facts = section('Dados do lote e suas evidências');
  const factOf = (label: RegExp): HTMLElement =>
    within(facts).getByText(label).closest('li') ?? facts;
  const elevator = factOf(/^Elevador:/u);
  fireEvent.change(within(elevator).getByLabelText('Valor'), { target: { value: '1' } });
  fireEvent.change(within(elevator).getByLabelText('Evidência'), {
    target: { value: 'confirmed' },
  });
  type(within(elevator).getByLabelText('Fonte'), 'Visita');
  fireEvent.click(within(elevator).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Dados do lote e suas evidências')).toHaveTextContent('Elevador: Sim');
  });
  const floor = factOf(/^Andar:/u);
  type(within(floor).getByLabelText('Valor'), '0');
  fireEvent.change(within(floor).getByLabelText('Evidência'), { target: { value: 'confirmed' } });
  type(within(floor).getByLabelText('Fonte'), 'Matrícula');
  fireEvent.click(within(floor).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Dados do lote e suas evidências')).toHaveTextContent('Andar: Térreo');
  });
  const bathrooms = factOf(/^Banheiros:/u);
  type(within(bathrooms).getByLabelText('Valor'), '2,5');
  fireEvent.click(within(bathrooms).getByRole('button', { name: 'Salvar' }));
  await expect(within(bathrooms).findByRole('alert')).resolves.toHaveTextContent(
    'Esse tipo de valor não serve para este dado.',
  );
  type(within(bathrooms).getByLabelText('Valor'), '2');
  fireEvent.change(within(bathrooms).getByLabelText('Evidência'), {
    target: { value: 'confirmed' },
  });
  type(within(bathrooms).getByLabelText('Fonte'), 'Fotos');
  fireEvent.click(within(bathrooms).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Dados do lote e suas evidências')).toHaveTextContent('Banheiros: 2');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('saves the sale terms and lists their versions', async () => {
  await openNewLot();
  const terms = section('Condições de venda');
  type(within(terms).getByLabelText('Leiloeiro'), 'Leilões Sergipe');
  expect(screen.getByText('Sem data de leilão')).toBeVisible();
  type(within(terms).getByLabelText('Data da praça 1'), '2027-01-10');
  type(within(terms).getAllByLabelText('Horário da praça').at(0) ?? terms, '10:00');
  type(within(terms).getAllByLabelText('Lance mínimo').at(0) ?? terms, 'x');
  fireEvent.click(within(terms).getByRole('button', { name: 'Salvar' }));
  await expect(within(terms).findByRole('alert')).resolves.toHaveTextContent(
    'O lance mínimo de uma praça',
  );
  type(within(terms).getAllByLabelText('Lance mínimo').at(0) ?? terms, '80.000,00');
  fireEvent.click(within(terms).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Condições de venda')).toHaveTextContent(
      'Todas as versões das condições de venda',
    );
  });
  expect(section('Condições de venda')).toHaveTextContent('Leilões Sergipe');
  const deadline = screen.getByText(/Próximo leilão/u).closest('p') ?? document.body;
  expect(deadline).toHaveTextContent('Praça 1 · 10 de jan. de 2027 às 10:00 em 32 dias');
  expect(deadline).toHaveTextContent('R$ 80.000,00');
  expect(section('Condições de venda')).toHaveTextContent('10 de jan. de 2027 às 10:00');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('saves the links of the documents and answers the checklist', async () => {
  await openNewLot();
  const documents = section('Documentos');
  type(within(documents).getByLabelText('Link do edital'), 'https://example.test/edital.pdf');
  fireEvent.click(within(documents).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(within(section('Documentos')).getByLabelText('Link do edital')).toHaveValue(
      'https://example.test/edital.pdf',
    );
  });
  const checklist = section('Checklist de diligência');
  const [first] = within(checklist).getAllByRole('listitem');
  const item = first ?? checklist;
  fireEvent.change(within(item).getByLabelText('Situação'), { target: { value: 'concern' } });
  type(within(item).getByLabelText('Observação'), 'Ver com o advogado');
  fireEvent.click(within(item).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Checklist de diligência')).toHaveTextContent('Ver com o advogado');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('records a debt the buyer pays and removes it', async () => {
  await openNewLot();
  const debts = section('Dívidas');
  type(within(debts).getByLabelText('Ano'), 'dois mil');
  type(within(debts).getByLabelText('Principal'), '1.000,00');
  type(within(debts).getByLabelText('Data de referência'), '2026-12-01');
  type(within(debts).getByLabelText('Fonte'), 'Prefeitura');
  fireEvent.change(within(debts).getByLabelText(/^Quem paga/u), { target: { value: 'buyer' } });
  fireEvent.click(within(debts).getByRole('button', { name: 'Registrar a dívida' }));
  await expect(within(debts).findByRole('alert')).resolves.toHaveTextContent(
    'Digite um ano válido para a dívida.',
  );
  type(within(debts).getByLabelText('Ano'), '2025');
  fireEvent.click(within(debts).getByRole('button', { name: 'Registrar a dívida' }));
  await waitFor(() => {
    expect(section('Dívidas')).toHaveTextContent('Dívidas que o comprador paga: R$ 1.000,00');
  });
  expect(section('Dívidas')).toHaveTextContent(
    'Chance de ficar com o comprador: alta, o edital põe a dívida no comprador.',
  );
  expect(within(section('Dívidas')).getByLabelText('Principal')).toHaveValue('');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(section('Dívidas')).getByRole('button', { name: 'Remover' }));
  await waitFor(() => {
    expect(section('Dívidas')).toHaveTextContent('Nenhuma dívida registrada ainda.');
  });
});

test('records a professional review of the assumptions it covers', async () => {
  await openNewLot();
  const reviews = section('Revisões profissionais');
  type(within(reviews).getByLabelText('Nome do profissional'), 'Dra. Lima');
  type(within(reviews).getByLabelText('Número de registro'), 'OAB 123');
  type(within(reviews).getByLabelText('Data da revisão'), '2026-12-05');
  type(within(reviews).getByLabelText('Escopo e conclusão'), 'Matrícula sem ônus');
  const [firstSubject] = within(reviews).getAllByRole('checkbox');
  fireEvent.click(firstSubject ?? reviews);
  fireEvent.click(within(reviews).getByRole('button', { name: 'Registrar a revisão' }));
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
  fireEvent.input(within(panel).getByLabelText('Texto da matrícula'), {
    target: {
      value:
        'R.2 Hipoteca em favor do banco. Av.3 Penhora do imóvel. Av.4 Penhora do imóvel. Av.5 Cancelamento da penhora da Av.3. R.6 Usufruto vitalício. Imóvel foreiro à União.',
    },
  });
  fireEvent.click(within(panel).getByRole('button', { name: 'Marcar pelo texto' }));
  expect(within(panel).getByLabelText('Hipoteca')).toBeChecked();
  expect(within(panel).getByLabelText('Usufruto')).toBeChecked();
  expect(within(panel).getByLabelText('Usucapião')).not.toBeChecked();
  expect(
    within(panel).getByLabelText('Imóvel foreiro (aforamento ou terreno de marinha)'),
  ).toBeChecked();
  fireEvent.change(
    within(panel).getByLabelText('Extrajudicial: o devedor foi intimado para purgar a mora?'),
    { target: { value: 'true' } },
  );
  expect(within(panel).getByLabelText('Penhoras na matrícula')).toHaveValue('1');
  fireEvent.change(within(panel).getByLabelText('O que vai a leilão'), {
    target: { value: 'ideal-fraction' },
  });
  fireEvent.change(within(panel).getByLabelText('O credor da hipoteca foi intimado?'), {
    target: { value: 'false' },
  });
  type(within(panel).getByLabelText('Fonte'), 'Matrícula de 2026');
  fireEvent.click(within(panel).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Matrícula e edital')).toHaveTextContent('Parte ideal:');
  });
  const saved = section('Matrícula e edital');
  expect(saved).toHaveTextContent('Hipoteca sem a intimação do credor confirmada');
  expect(saved).toHaveTextContent('Usufruto: quem tem o direito');
  expect(saved.querySelector('[data-tone="loss"]')).not.toBeNull();
  expect(saved).toHaveTextContent('Risco geral: Alto.');
  expect(saved).toHaveTextContent('Imóvel foreiro: a transferência paga laudêmio');
  expect(
    within(saved).getByLabelText('Extrajudicial: o devedor foi intimado para purgar a mora?'),
  ).toHaveValue('true');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  type(within(saved).getByLabelText('Penhoras na matrícula'), 'duas');
  fireEvent.click(within(saved).getByRole('button', { name: 'Salvar' }));
  await expect(within(saved).findByRole('alert')).resolves.toHaveTextContent(
    'Confira o que vai a leilão',
  );
});
