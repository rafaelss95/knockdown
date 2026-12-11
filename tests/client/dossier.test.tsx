import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { chooseOption } from '#tests/client/controls.ts';
import { appBar, openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { panelSection } from '#tests/client/sections.ts';
import { referenceDeal } from '#tests/support/deal-setup.ts';

const FIRST_EMAIL = 'first@example.test';
const MEMBER_ROW_COUNT = 5;

async function openReference(path: string): Promise<string> {
  const { opportunity, ports } = await referenceDeal();
  serveLocalWorker(ports, FIRST_EMAIL);
  openApplication(`/opportunities/${opportunity.id}/${path}`);
  await screen.findByRole('heading', { level: 1 });
  return opportunity.groupId;
}

function section(name: string): HTMLElement {
  return panelSection(name);
}

test('prints the dossier of a lot with every number and its evidence', async () => {
  const groupId = await openReference('dossier');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Dossiê · Apartamento · Rua Exemplo, 100, Apto 201',
  );
  expect(document.body).toHaveTextContent('Gerado por first');
  expect(document.body).toHaveTextContent('R$ 101.425,89');
  expect(section('Planilha de custos')).toHaveTextContent('Agregado a detalhar');
  expect(section('Dados do lote e suas evidências')).toHaveTextContent('Preço');
  expect(section('Dívidas')).toHaveTextContent('Nenhuma dívida registrada ainda.');
  expect(section('Histórico')).toHaveTextContent('list.csv');
  await waitFor(() => {
    expect(within(appBar()).getByRole('link', { name: 'Lotes' })).toHaveAttribute(
      'href',
      `/groups/${groupId}`,
    );
  });
  const checklist = section('Checklist de diligência');
  const [first] = within(checklist).getAllByRole('listitem');
  fireEvent.click(within(first ?? checklist).getByRole('button'));
  const item = await screen.findByRole('dialog');
  fireEvent.input(within(item).getByLabelText('Observação'), { target: { value: 'Tudo certo' } });
  fireEvent.click(within(item).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => {
    expect(section('Checklist de diligência')).toHaveTextContent('Tudo certo');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('exports the dossier with the sections the person chose', async () => {
  await openReference('dossier');
  const print = vi.spyOn(window, 'print').mockReturnValue();
  fireEvent.click(screen.getByRole('button', { name: 'Exportar dossiê' }));
  const dialog = await screen.findByRole('dialog', { name: 'Exportar dossiê' });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Incluir histórico' }));
  fireEvent.click(within(dialog).getByRole('button', { name: 'Gerar PDF' }));
  await waitFor(() => {
    expect(print).toHaveBeenCalledWith();
  });
  expect(section('Histórico').closest('[data-print]')).toHaveAttribute('data-print', 'hidden');
  expect(section('Planilha de custos').closest('.print-part')).not.toHaveAttribute('data-print');
});

test('simulates another group without changing the deal', async () => {
  await openReference('group-simulation');
  expect(screen.getByLabelText('Membro 1 · Aporte máximo (R$)')).toHaveValue('40.000,00');
  fireEvent.input(screen.getByLabelText('Membro 4 · Aporte máximo (R$)'), {
    target: { value: 'muito' },
  });
  expect(screen.getByLabelText('Membro 4 · Aporte máximo (R$)')).toHaveValue('');
  fireEvent.input(screen.getByLabelText('Membro 4 · Aporte máximo (R$)'), {
    target: { value: '1,2,3' },
  });
  expect(screen.getByLabelText('Membro 4 · Aporte máximo (R$)')).toHaveValue('1,23');
  fireEvent.input(screen.getByLabelText('Membro 4 · Aporte máximo (R$)'), {
    target: { value: ',' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Simular' }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    'Digite pelo menos um aporte',
  );
  fireEvent.input(screen.getByLabelText('Membro 4 · Aporte máximo (R$)'), {
    target: { value: '35.000,00' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Simular' }));
  const result = await screen.findByRole('heading', { name: 'Grupo simulado' });
  const panel = result.closest('section') ?? document.body;
  expect(within(panel).getAllByRole('row')).toHaveLength(MEMBER_ROW_COUNT);
  expect(panel).toHaveTextContent('Lance máximo pelo bolso');
  await chooseOption(screen.getByLabelText('Cotas'), 'Percentuais digitados');
  fireEvent.click(screen.getByRole('button', { name: 'Simular' }));
  await waitFor(() => {
    expect(
      screen.getByRole('heading', { name: 'Grupo simulado' }).closest('section'),
    ).toHaveTextContent('As cotas digitadas');
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});
