import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { AssumptionsRequest, CreatedLot } from '#source/contract/api';
import { importLots } from '#source/application/list-import';
import { signIn } from '#source/application/people';
import { copy, propertyKindLabel, verdictLabel } from '#source/client/copy';
import { PropertyKind } from '#source/domain/lot';
import { Verdict } from '#source/domain/verdict';
import { markupProblems } from '#tests/client/clean-markup';
import { dialogClosed, loadedDialog, openDialog } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { panelSection } from '#tests/client/sections';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client';
import {
  otherStreetAddress,
  sampleCity,
  sampleNeighborhood,
  sampleStreetAddress,
} from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

const PRICE_IN_CENTS = 9_000_000;
const SECOND_STAGE_PRICE_IN_CENTS = 6_000_000;
const STAGE_COUNT = 2;
const CITY_ROW_COUNT = 2;
const APPRAISAL_IN_CENTS = 15_000_000;
const HIGH_APPRAISAL_IN_CENTS = 30_000_000;
const WHOLE_APPRAISAL_IN_BASIS_POINTS = 10_000;
const HALF_APPRAISAL_IN_BASIS_POINTS = 5000;
const COMMISSION_IN_BASIS_POINTS = 500;
const TRANSFER_TAX_IN_BASIS_POINTS = 300;
const DEED_IN_CENTS = 250_000;
const RENOVATION_IN_CENTS = 1_000_000;
const CONDOMINIUM_FEE_IN_CENTS = 40_000;
const PROPERTY_TAX_IN_CENTS = 10_000;
const MONTHS_TO_SALE = 12;
const BROKERAGE_IN_BASIS_POINTS = 600;
const INCOME_TAX_IN_BASIS_POINTS = 1500;
const TARGET_RETURN_IN_BASIS_POINTS = 2000;

function assumptions(appraisalShareInBasisPoints: number): AssumptionsRequest {
  return {
    appraisalShareInBasisPoints,
    auctioneerCommissionInBasisPoints: COMMISSION_IN_BASIS_POINTS,
    brokerageInBasisPoints: BROKERAGE_IN_BASIS_POINTS,
    cityPrices: [],
    condominiumFeePerMonthInCents: CONDOMINIUM_FEE_IN_CENTS,
    deedAndRegistrationInCents: DEED_IN_CENTS,
    documentsInCents: 0,
    evictionFeesInCents: 0,
    evictionInCents: 0,
    incomeTaxInBasisPoints: INCOME_TAX_IN_BASIS_POINTS,
    legalAdvisoryInBasisPoints: 0,
    monthsToSale: MONTHS_TO_SALE,
    municipalPropertyTaxPerMonthInCents: PROPERTY_TAX_IN_CENTS,
    propertyTransferTaxInBasisPoints: TRANSFER_TAX_IN_BASIS_POINTS,
    renovationInCents: RENOVATION_IN_CENTS,
    renovationPerSquareMeterInCents: null,
    targetReturnInBasisPoints: TARGET_RETURN_IN_BASIS_POINTS,
  };
}

async function judgedLot(appraisalShareInBasisPoints: number): Promise<JudgedLot> {
  return judgedLotFor(serveLocalWorker(), appraisalShareInBasisPoints);
}

async function judgedLotFor(
  worker: ReturnType<typeof serveLocalWorker>,
  appraisalShareInBasisPoints: number,
): Promise<JudgedLot> {
  const client = apiClient(worker.ports);
  const groupPath = await newGroupPath(client);
  await client.post(`${groupPath}/assumptions`, assumptions(appraisalShareInBasisPoints));
  const created = await jsonOf<CreatedLot>(
    client.post(`${groupPath}/opportunities`, {
      address: sampleStreetAddress,
      appraisalValueInCents: APPRAISAL_IN_CENTS,
      city: sampleCity,
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  return {
    groupId: groupPath.replace('/api/groups/', ''),
    opportunityId: created.opportunity.id,
  };
}

function section(name: string): HTMLElement {
  return panelSection(name);
}

test('shows the verdict of a lot with the group assumptions and the bid for the target', async () => {
  const { opportunityId } = await judgedLot(WHOLE_APPRAISAL_IN_BASIS_POINTS);
  openApplication(`/opportunities/${opportunityId}`);
  await screen.findByRole('heading', { level: 2, name: copy.verdict.title });
  const verdict = section(copy.verdict.title);
  expect(verdict).toHaveTextContent('abaixo do alvo');
  expect(verdict).toHaveTextContent('retorno 15,92% no lance de R$ 90.000,00');
  expect(verdict).toHaveTextContent('alvo 20,00%');
  expect(verdict).toHaveTextContent(copy.verdict.maximumBid);
  expect(verdict).toHaveTextContent('não uma recomendação');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(screen.getByRole('tab', { name: copy.lot.tabCheck }));
  await expect(
    screen.findByText(/O IR incide sobre o ganho sem abater condomínio/u),
  ).resolves.toBeVisible();
});

test('lists the verdict of each upcoming auction stage', async () => {
  const worker = serveLocalWorker();
  const { opportunityId } = await judgedLotFor(worker, WHOLE_APPRAISAL_IN_BASIS_POINTS);
  await apiClient(worker.ports).post(`/api/opportunities/${opportunityId}/sale-terms`, {
    auctioneer: '',
    commissionRule: '',
    declaredDebts: '',
    fgtsAcceptance: 'pending',
    financingAcceptance: 'pending',
    occupancy: 'unknown',
    paymentRules: '',
    source: 'Edital',
    stages: [
      { minimumPriceInCents: PRICE_IN_CENTS, startsAt: null, startsOn: '2027-01-10' },
      { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2027-01-25' },
    ],
  });
  openApplication(`/opportunities/${opportunityId}`);
  await screen.findByRole('heading', { level: 3, name: copy.verdict.stages });
  const verdict = section(copy.verdict.title);
  expect(verdict).toHaveTextContent(verdictLabel(Verdict.WORTHWHILE));
  expect(verdict).toHaveTextContent('no lance de R$ 60.000,00');
  expect(verdict).toHaveTextContent(
    /Só vale a pena na 2ª praça, 25 de jan\. de 2027\. Na 1ª praça, o lance mínimo passa R\$\s[\d.,]+ do lance máximo para a meta\./u,
  );
  expect(within(verdict).getAllByRole('listitem')).toHaveLength(STAGE_COUNT);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('sums up the lots worth buying at the top of the list', async () => {
  const worker = serveLocalWorker();
  const { groupId } = await judgedLotFor(worker, WHOLE_APPRAISAL_IN_BASIS_POINTS);
  const created = await jsonOf<CreatedLot>(
    apiClient(worker.ports).post(`/api/groups/${groupId}/opportunities`, {
      address: otherStreetAddress,
      appraisalValueInCents: APPRAISAL_IN_CENTS,
      city: sampleCity,
      kind: 'house',
      priceInCents: SECOND_STAGE_PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  await apiClient(worker.ports).post(`/api/opportunities/${created.opportunity.id}/sale-terms`, {
    auctioneer: '',
    commissionRule: '',
    declaredDebts: '',
    fgtsAcceptance: 'pending',
    financingAcceptance: 'pending',
    occupancy: 'unknown',
    paymentRules: '',
    source: 'Edital',
    stages: [
      { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-12' },
    ],
  });
  openApplication(`/groups/${groupId}`);
  await screen.findByRole('heading', { level: 2, name: copy.today.summary });
  const digest = section(copy.today.summary);
  expect(digest).toHaveTextContent(copy.today.auctionsPrefix);
  expect(within(digest).getByText(copy.today.worthwhileNow).closest('div')).toHaveTextContent(
    'Valem a pena agora1',
  );
  expect(within(digest).getByText(copy.today.worthwhileLater).closest('div')).toHaveTextContent(
    'Valem só na próxima praça0',
  );
  expect(within(digest).getByText(copy.today.belowTarget).closest('div')).toHaveTextContent(
    'Abaixo do alvo1',
  );
  expect(within(digest).getAllByRole('link', { name: otherStreetAddress })[0]).toHaveAttribute(
    'href',
    `/opportunities/${created.opportunity.id}`,
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('tells how many active lots the group assumptions reach', async () => {
  const { groupId } = await judgedLot(HALF_APPRAISAL_IN_BASIS_POINTS);
  openApplication(`/groups/${groupId}/settings`);
  await screen.findByRole('heading', { level: 2, name: copy.assumption.title });
  expect(section(copy.assumption.title)).toHaveTextContent('Afeta 1 lote ativo.');
});

test('marks a lot that loses money in the list', async () => {
  const { groupId } = await judgedLot(HALF_APPRAISAL_IN_BASIS_POINTS);
  openApplication(`/groups/${groupId}`);
  const title = await screen.findByRole('link', { name: propertyKindLabel(PropertyKind.HOUSE) });
  const row = title.closest('tr') ?? document.body;
  expect(row).toHaveTextContent('prejuízo');
  expect(row).toHaveTextContent('dá prejuízo já no lance mínimo');
});

test('saves the group assumptions on the members page and keeps the minus sign out', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`/groups/${groupPath.replace('/api/groups/', '')}/settings`);
  await screen.findByRole('heading', { level: 2, name: copy.assumption.title });
  expect(section(copy.assumption.title)).toHaveTextContent(
    'Nenhum lote ativo usa estas premissas agora.',
  );
  const panel = await openDialog(section(copy.assumption.title), copy.assumption.edit);
  const target = within(panel).getByLabelText(copy.verdict.targetReturn);
  expect(target).toHaveAttribute('placeholder', 'Padrão: 20,00');
  expect(within(panel).getByLabelText(copy.scenario.monthsToSale)).toHaveAttribute(
    'placeholder',
    'Padrão: 12',
  );
  expect(within(panel).getByLabelText(copy.assumption.renovation)).not.toHaveAttribute(
    'placeholder',
  );
  fireEvent.input(target, { target: { value: '20' } });
  fireEvent.input(within(panel).getByLabelText(copy.assumption.renovation), {
    target: { value: '15.000,00' },
  });
  fireEvent.input(within(panel).getByLabelText(copy.scenario.monthsToSale), {
    target: { value: '12' },
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(panel).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(section(copy.assumption.title)).toHaveTextContent('20,00');
  });
  const saved = await openDialog(section(copy.assumption.title), copy.assumption.edit);
  expect(within(saved).getByLabelText(copy.verdict.targetReturn)).toHaveValue('20,00');
  expect(within(saved).getByLabelText(copy.assumption.renovation)).toHaveValue('15.000,00');
  expect(within(saved).getByLabelText(copy.scenario.monthsToSale)).toHaveValue('12');
  fireEvent.input(within(saved).getByLabelText(copy.assumption.renovation), {
    target: { value: '-5' },
  });
  expect(within(saved).getByLabelText(copy.assumption.renovation)).toHaveValue('5');
  fireEvent.click(within(saved).getByRole('button', { name: copy.action.cancel }));
  const ask = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(ask).getByRole('button', { name: copy.action.confirm }));
  await dialogClosed();
  expect(section(copy.assumption.title)).toHaveTextContent('20,00');
});

type JudgedLot = {
  groupId: string;
  opportunityId: string;
};

test('saves a sale price per square meter for a city', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  openApplication(`/groups/${groupPath.replace('/api/groups/', '')}/settings`);
  await screen.findByRole('heading', { level: 2, name: copy.assumption.title });
  const panel = await openDialog(section(copy.assumption.title), copy.assumption.edit);
  fireEvent.input(within(panel).getByLabelText(copy.address.city), {
    target: { value: sampleCity },
  });
  fireEvent.input(within(panel).getByLabelText(copy.address.state), { target: { value: 'to' } });
  fireEvent.input(within(panel).getByLabelText(copy.address.neighborhood), {
    target: { value: sampleNeighborhood },
  });
  fireEvent.input(within(panel).getByLabelText(copy.common.pricePerSquareMeter), {
    target: { value: '2.500,00' },
  });
  fireEvent.input(within(panel).getByLabelText(copy.assumption.renovationPerSquareMeter), {
    target: { value: '300' },
  });
  fireEvent.click(within(panel).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  const saved = await openDialog(section(copy.assumption.title), copy.assumption.edit);
  expect(within(saved).getAllByLabelText(copy.address.state)).toHaveLength(CITY_ROW_COUNT);
  const [state] = within(saved).getAllByLabelText(copy.address.state);
  expect(state).toHaveValue('TO');
  expect(within(saved).getAllByLabelText(copy.address.neighborhood)[0]).toHaveValue(
    sampleNeighborhood,
  );
  expect(within(saved).getAllByLabelText(copy.common.pricePerSquareMeter)[0]).toHaveValue(
    '2.500,00',
  );
  expect(within(saved).getByLabelText(copy.assumption.renovationPerSquareMeter)).toHaveValue(
    '300,00',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('compares the appraisal of a lot with its neighborhood', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  const owner = await signIn(worker.ports, 'owner@example.test');
  await importLots(
    worker.ports,
    owner,
    groupId,
    [
      sampleLot({ appraisalValueInCents: APPRAISAL_IN_CENTS, sourceIdentifier: 'one' }),
      sampleLot({ appraisalValueInCents: APPRAISAL_IN_CENTS, sourceIdentifier: 'two' }),
      sampleLot({ appraisalValueInCents: HIGH_APPRAISAL_IN_CENTS, sourceIdentifier: 'three' }),
    ],
    'list.csv',
  );
  const lots = await worker.ports.opportunities.forGroup(groupId);
  const expensive = lots.find((item) => item.lot.sourceIdentifier === 'three');
  openApplication(`/opportunities/${expensive?.id ?? ''}`);
  await screen.findByRole('heading', { level: 2, name: copy.verdict.title });
  const verdict = section(copy.verdict.title);
  expect(verdict).toHaveTextContent(copy.neighborhood.appraisal);
  expect(verdict).toHaveTextContent('mediana do bairro (3 lotes)');
  expect(verdict).toHaveTextContent('(+100,00%)');
  expect(verdict).toHaveTextContent('bem acima da dos vizinhos');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('warns that the verdicts use the system defaults until the group sets its target', async () => {
  const worker = serveLocalWorker();
  const groupPath = await newGroupPath(apiClient(worker.ports));
  const groupId = groupPath.replace('/api/groups/', '');
  const owner = await signIn(worker.ports, 'owner@example.test');
  await importLots(worker.ports, owner, groupId, [sampleLot()], 'list.csv');
  openApplication(`/groups/${groupId}`);
  await expect(screen.findByText(/usam os valores padrão do sistema/u)).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(screen.getByRole('button', { name: copy.group.target }));
  const dialog = await loadedDialog(await screen.findByRole('dialog', { name: copy.group.target }));
  const target = within(dialog).getByLabelText(copy.verdict.targetReturn);
  fireEvent.change(target, { target: { value: '-5' } });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(within(dialog).findByRole('alert')).resolves.toBeVisible();
  fireEvent.change(target, { target: { value: '20' } });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(screen.queryByText(/usam os valores padrão do sistema/u)).toBeNull();
  });
  const chip = await screen.findByRole('button', { name: 'Alvo do grupo: 20,00%' });
  fireEvent.click(chip);
  const edit = await loadedDialog(await screen.findByRole('dialog', { name: copy.group.target }));
  expect(within(edit).getByLabelText(copy.verdict.targetReturn)).toHaveValue('20,00');
});
