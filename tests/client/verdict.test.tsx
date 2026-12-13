import { fireEvent, getDefaultNormalizer, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { AssumptionsRequest } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { formatCalendarDate } from '#source/client/format';
import { stageLabel, verdictLabel } from '#source/client/texts/group-labels';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  assumedLotText,
  defaultPlaceholder,
  groupTargetChipText,
  momentText,
  stageWaitText,
} from '#source/client/texts/sentences';
import { createdLotSchema } from '#source/contract/api';
import { PropertyKind } from '#source/domain/lot';
import { Verdict } from '#source/domain/verdict';
import { markupProblems } from '#tests/client/clean-markup';
import { dialogClosed, loadedDialog, openDialog, withAnyMoney } from '#tests/client/controls';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker';
import { panelSection } from '#tests/client/sections';
import { workerGroup, workerGroupWithLots } from '#tests/client/worker-lots';
import { apiClient, jsonOf, newGroupPath } from '#tests/support/api-client';
import {
  otherStreetAddress,
  sampleCity,
  sampleNeighborhood,
  sampleStreetAddress,
} from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';

const PAUSED_NOTICE = `${copy.funnel.pausedText}. ${screenCopy.assumption.defaultsNotice}`;
const PRICE_IN_CENTS = 9_000_000;
const SALE_TERMS_SOURCE = 'Edital 12/2026';
const SECOND_STAGE_DATE = '2027-01-25';
const SECOND_STAGE_NUMBER = 2;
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
  const created = await jsonOf(
    createdLotSchema,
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
  return { groupId: groupPath.replace('/api/groups/', ''), opportunityId: created.opportunity.id };
}

test('shows the verdict of a lot with the group assumptions and the bid for the target', async () => {
  const { opportunityId } = await judgedLot(WHOLE_APPRAISAL_IN_BASIS_POINTS);
  openApplication(`/opportunities/${opportunityId}`);
  await screen.findByRole('heading', { level: 2, name: screenCopy.verdict.title });
  const verdict = panelSection(screenCopy.verdict.title);
  expect(verdict).toHaveTextContent(verdictLabel(Verdict.BELOW_TARGET).toLocaleLowerCase('pt-BR'));
  expect(verdict).toHaveTextContent(
    `${screenCopy.verdict.return} 15,92% ${screenCopy.verdict.atBid} R$ 90.000,00`,
  );
  expect(verdict).toHaveTextContent(`${screenCopy.verdict.target} 20,00%`);
  expect(verdict).toHaveTextContent(screenCopy.verdict.maximumBid);
  expect(verdict).toHaveTextContent(screenCopy.verdict.note);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(screen.getByRole('tab', { name: copy.lot.tabCheck }));
  await expect(
    screen.findByText(screenCopy.assumption.incomeTaxNote, {
      normalizer: getDefaultNormalizer({ collapseWhitespace: false }),
    }),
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
    source: SALE_TERMS_SOURCE,
    stages: [
      { minimumPriceInCents: PRICE_IN_CENTS, startsAt: null, startsOn: '2027-01-10' },
      {
        minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS,
        startsAt: null,
        startsOn: SECOND_STAGE_DATE,
      },
    ],
  });
  openApplication(`/opportunities/${opportunityId}`);
  await screen.findByRole('heading', { level: 3, name: screenCopy.verdict.stages });
  const verdict = panelSection(screenCopy.verdict.title);
  expect(verdict).toHaveTextContent(verdictLabel(Verdict.WORTHWHILE));
  expect(verdict).toHaveTextContent(`${screenCopy.verdict.atBid} R$ 60.000,00`);
  expect(verdict).toHaveTextContent(
    withAnyMoney((gap) =>
      stageWaitText(
        stageLabel(SECOND_STAGE_NUMBER),
        momentText(formatCalendarDate(SECOND_STAGE_DATE), null),
        stageLabel(1),
        gap,
      ),
    ),
  );
  expect(within(verdict).getAllByRole('listitem')).toHaveLength(STAGE_COUNT);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('sums up the lots worth buying at the top of the list', async () => {
  const worker = serveLocalWorker();
  const { groupId } = await judgedLotFor(worker, WHOLE_APPRAISAL_IN_BASIS_POINTS);
  const created = await jsonOf(
    createdLotSchema,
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
    source: SALE_TERMS_SOURCE,
    stages: [
      { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-12' },
    ],
  });
  openApplication(`/groups/${groupId}`);
  await screen.findByRole('heading', { level: 2, name: screenCopy.today.summary });
  const digest = panelSection(screenCopy.today.summary);
  expect(digest).toHaveTextContent(screenCopy.today.auctionsPrefix);
  expect(within(digest).getByText(screenCopy.today.worthwhileNow).closest('div')).toHaveTextContent(
    `${screenCopy.today.worthwhileNow}1`,
  );
  expect(
    within(digest).getByText(screenCopy.today.worthwhileLater).closest('div'),
  ).toHaveTextContent(`${screenCopy.today.worthwhileLater}0`);
  expect(within(digest).getByText(screenCopy.today.belowTarget).closest('div')).toHaveTextContent(
    `${screenCopy.today.belowTarget}1`,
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
  await screen.findByRole('heading', { level: 2, name: screenCopy.assumption.title });
  expect(panelSection(screenCopy.assumption.title)).toHaveTextContent(assumedLotText(1));
});

test('marks a lot that loses money in the list', async () => {
  const { groupId } = await judgedLot(HALF_APPRAISAL_IN_BASIS_POINTS);
  openApplication(`/groups/${groupId}`);
  const title = await screen.findByRole('link', { name: propertyKindLabel(PropertyKind.HOUSE) });
  const row = title.closest('tr') ?? document.body;
  expect(row).toHaveTextContent(verdictLabel(Verdict.LOSS).toLocaleLowerCase('pt-BR'));
  expect(row).toHaveTextContent(screenCopy.verdict.lossReason);
});

test('saves the group assumptions on the members page and keeps the minus sign out', async () => {
  const { groupId } = await workerGroup();
  openApplication(`/groups/${groupId}/settings`);
  await screen.findByRole('heading', { level: 2, name: screenCopy.assumption.title });
  expect(panelSection(screenCopy.assumption.title)).toHaveTextContent(assumedLotText(0));
  const panel = await openDialog(
    panelSection(screenCopy.assumption.title),
    screenCopy.assumption.edit,
  );
  const target = within(panel).getByLabelText(screenCopy.verdict.targetReturn);
  expect(target).toHaveAttribute('placeholder', defaultPlaceholder('20,00'));
  expect(within(panel).getByLabelText(screenCopy.scenario.monthsToSale)).toHaveAttribute(
    'placeholder',
    defaultPlaceholder('12'),
  );
  expect(within(panel).getByLabelText(screenCopy.assumption.renovation)).not.toHaveAttribute(
    'placeholder',
  );
  fireEvent.input(target, { target: { value: '20' } });
  fireEvent.input(within(panel).getByLabelText(screenCopy.assumption.renovation), {
    target: { value: '15.000,00' },
  });
  fireEvent.input(within(panel).getByLabelText(screenCopy.scenario.monthsToSale), {
    target: { value: '12' },
  });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(panel).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  await waitFor(() => {
    expect(panelSection(screenCopy.assumption.title)).toHaveTextContent('20,00');
  });
  const saved = await openDialog(
    panelSection(screenCopy.assumption.title),
    screenCopy.assumption.edit,
  );
  expect(within(saved).getByLabelText(screenCopy.verdict.targetReturn)).toHaveValue('20,00');
  expect(within(saved).getByLabelText(screenCopy.assumption.renovation)).toHaveValue('15.000,00');
  expect(within(saved).getByLabelText(screenCopy.scenario.monthsToSale)).toHaveValue('12');
  fireEvent.input(within(saved).getByLabelText(screenCopy.assumption.renovation), {
    target: { value: '-5' },
  });
  expect(within(saved).getByLabelText(screenCopy.assumption.renovation)).toHaveValue('5');
  fireEvent.click(within(saved).getByRole('button', { name: copy.action.cancel }));
  const ask = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(within(ask).getByRole('button', { name: copy.action.confirm }));
  await dialogClosed();
  expect(panelSection(screenCopy.assumption.title)).toHaveTextContent('20,00');
});

type JudgedLot = { groupId: string; opportunityId: string };

test('saves a sale price per square meter for a city', async () => {
  const { groupId } = await workerGroup();
  openApplication(`/groups/${groupId}/settings`);
  await screen.findByRole('heading', { level: 2, name: screenCopy.assumption.title });
  const panel = await openDialog(
    panelSection(screenCopy.assumption.title),
    screenCopy.assumption.edit,
  );
  fireEvent.input(within(panel).getByLabelText(screenCopy.address.city), {
    target: { value: sampleCity },
  });
  fireEvent.input(within(panel).getByLabelText(screenCopy.address.state), {
    target: { value: 'to' },
  });
  fireEvent.input(within(panel).getByLabelText(screenCopy.address.neighborhood), {
    target: { value: sampleNeighborhood },
  });
  fireEvent.input(within(panel).getByLabelText(copy.common.pricePerSquareMeter), {
    target: { value: '2.500,00' },
  });
  fireEvent.input(within(panel).getByLabelText(screenCopy.assumption.renovationPerSquareMeter), {
    target: { value: '300' },
  });
  fireEvent.click(within(panel).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  const saved = await openDialog(
    panelSection(screenCopy.assumption.title),
    screenCopy.assumption.edit,
  );
  expect(within(saved).getAllByLabelText(screenCopy.address.state)).toHaveLength(CITY_ROW_COUNT);
  const [state] = within(saved).getAllByLabelText(screenCopy.address.state);
  expect(state).toHaveValue('TO');
  expect(within(saved).getAllByLabelText(screenCopy.address.neighborhood)[0]).toHaveValue(
    sampleNeighborhood,
  );
  expect(within(saved).getAllByLabelText(copy.common.pricePerSquareMeter)[0]).toHaveValue(
    '2.500,00',
  );
  expect(within(saved).getByLabelText(screenCopy.assumption.renovationPerSquareMeter)).toHaveValue(
    '300,00',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('compares the appraisal of a lot with its neighborhood', async () => {
  const { groupId, worker } = await workerGroupWithLots(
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
  await screen.findByRole('heading', { level: 2, name: screenCopy.verdict.title });
  const verdict = panelSection(screenCopy.verdict.title);
  expect(verdict).toHaveTextContent(screenCopy.neighborhood.appraisal);
  expect(verdict).toHaveTextContent(
    `${screenCopy.neighborhood.median} (3 ${screenCopy.neighborhood.lots})`,
  );
  expect(verdict).toHaveTextContent('(+100,00%)');
  expect(verdict).toHaveTextContent(screenCopy.neighborhood.aboveWarning);
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('warns that the verdicts use the system defaults until the group sets its target', async () => {
  const { groupId } = await workerGroupWithLots([sampleLot()], 'list.csv');
  openApplication(`/groups/${groupId}`);
  await expect(screen.findByText(PAUSED_NOTICE)).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(screen.getByRole('button', { name: copy.group.target }));
  const dialog = await loadedDialog(await screen.findByRole('dialog', { name: copy.group.target }));
  const target = within(dialog).getByLabelText(screenCopy.verdict.targetReturn);
  fireEvent.change(target, { target: { value: '-5' } });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await expect(within(dialog).findByRole('alert')).resolves.toBeVisible();
  fireEvent.change(target, { target: { value: '20' } });
  fireEvent.click(within(dialog).getByRole('button', { name: copy.action.save }));
  await waitFor(() => {
    expect(screen.queryByText(PAUSED_NOTICE)).toBeNull();
  });
  const chip = await screen.findByRole('button', { name: groupTargetChipText('20,00%') });
  fireEvent.click(chip);
  const edit = await loadedDialog(await screen.findByRole('dialog', { name: copy.group.target }));
  expect(within(edit).getByLabelText(screenCopy.verdict.targetReturn)).toHaveValue('20,00');
});
