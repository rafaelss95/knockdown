import { fireEvent, getDefaultNormalizer, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { WorkerGroupWithHouse } from '#tests/client/worker-lots';
import { copy } from '#source/client/copy';
import { formatCalendarDate } from '#source/client/format';
import { stageLabel, verdictLabel } from '#source/client/texts/group-labels';
import { groupTargetChipText } from '#source/client/texts/group-texts';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  assumedLotText,
  defaultPlaceholder,
  momentText,
  stageWaitText,
} from '#source/client/texts/sentences';
import { createdLotSchema } from '#source/contract/api';
import { PropertyKind } from '#source/domain/lot';
import { emptySaleTerms } from '#source/domain/sale-terms';
import { Verdict } from '#source/domain/verdict';
import { markupProblems } from '#tests/client/clean-markup';
import {
  dialogClosed,
  loadedDialog,
  openDialog,
  typeInto,
  withAnyMoney,
} from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { roleAround } from '#tests/client/parts';
import { panelSection } from '#tests/client/sections';
import { workerGroup, workerGroupWithLots } from '#tests/client/worker-lots';
import { apiClient, jsonOf } from '#tests/support/api-client';
import { groupAssumptions, WHOLE_APPRAISAL_IN_BASIS_POINTS } from '#tests/support/assumption-setup';
import {
  OTHER_STREET_ADDRESS,
  SAMPLE_CITY,
  SAMPLE_NEIGHBORHOOD,
  SAMPLE_STREET_ADDRESS,
} from '#tests/support/fake';
import { sampleLot } from '#tests/support/ports';
import { required } from '#tests/support/required';

const PAUSED_NOTICE = `${copy.funnel.pausedText}. ${screenCopy.assumption.defaultsNotice}`;
const PRICE_IN_CENTS = 9_000_000;
const SECOND_STAGE_DATE = '2027-01-25';
const SECOND_STAGE_NUMBER = 2;
const SECOND_STAGE_PRICE_IN_CENTS = 6_000_000;
const STAGE_COUNT = 2;
const CITY_ROW_COUNT = 2;
const APPRAISAL_IN_CENTS = 15_000_000;
const HALF_APPRAISAL_IN_BASIS_POINTS = 5000;

async function judgedLot(appraisalShareInBasisPoints: number): Promise<WorkerGroupWithHouse> {
  const { groupId, worker } = await workerGroup();
  const client = apiClient(worker.ports);
  await client.post(
    `/api/groups/${groupId}/assumptions`,
    groupAssumptions({ appraisalShareInBasisPoints }),
  );
  const created = await jsonOf(
    createdLotSchema,
    client.post(`/api/groups/${groupId}/opportunities`, {
      address: SAMPLE_STREET_ADDRESS,
      appraisalValueInCents: APPRAISAL_IN_CENTS,
      city: SAMPLE_CITY,
      kind: 'house',
      priceInCents: PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  return { groupId, opportunityId: created.opportunity.id, worker };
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
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(screen.getByRole('tab', { name: copy.lot.tabCheck }));
  await expect(
    screen.findByText(screenCopy.assumption.incomeTaxNote, {
      normalizer: getDefaultNormalizer({ collapseWhitespace: false }),
    }),
  ).resolves.toBeVisible();
});

test('lists the verdict of each upcoming auction stage', async () => {
  const { opportunityId, worker } = await judgedLot(WHOLE_APPRAISAL_IN_BASIS_POINTS);
  await apiClient(worker.ports).post(`/api/opportunities/${opportunityId}/sale-terms`, {
    ...emptySaleTerms(),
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
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('sums up the lots worth buying at the top of the list', async () => {
  const { groupId, worker } = await judgedLot(WHOLE_APPRAISAL_IN_BASIS_POINTS);
  const created = await jsonOf(
    createdLotSchema,
    apiClient(worker.ports).post(`/api/groups/${groupId}/opportunities`, {
      address: OTHER_STREET_ADDRESS,
      appraisalValueInCents: APPRAISAL_IN_CENTS,
      city: SAMPLE_CITY,
      kind: 'house',
      priceInCents: SECOND_STAGE_PRICE_IN_CENTS,
      saleType: 'judicial',
      state: 'to',
    }),
  );
  await apiClient(worker.ports).post(`/api/opportunities/${created.opportunity.id}/sale-terms`, {
    ...emptySaleTerms(),
    stages: [
      { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-12' },
    ],
  });
  openApplication(`/groups/${groupId}`);
  await screen.findByRole('heading', { level: 2, name: screenCopy.today.summary });
  const digest = panelSection(screenCopy.today.summary);
  expect(digest).toHaveTextContent(screenCopy.today.auctionsPrefix);
  expect(
    roleAround(within(digest).getByText(screenCopy.today.worthwhileNow), 'term').parentElement,
  ).toHaveTextContent(`${screenCopy.today.worthwhileNow}1`);
  expect(
    roleAround(within(digest).getByText(screenCopy.today.worthwhileLater), 'term').parentElement,
  ).toHaveTextContent(`${screenCopy.today.worthwhileLater}0`);
  expect(
    roleAround(within(digest).getByText(screenCopy.today.belowTarget), 'term').parentElement,
  ).toHaveTextContent(`${screenCopy.today.belowTarget}1`);
  const [lotLink] = within(digest).getAllByRole('link', { name: OTHER_STREET_ADDRESS });
  expect(lotLink).toHaveAttribute('href', `/opportunities/${created.opportunity.id}`);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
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
  const row = roleAround(title, 'row');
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
  typeInto(target, '20');
  typeInto(within(panel).getByLabelText(screenCopy.assumption.renovation), '15.000,00');
  typeInto(within(panel).getByLabelText(screenCopy.scenario.monthsToSale), '12');
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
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
  typeInto(within(saved).getByLabelText(screenCopy.assumption.renovation), '-5');
  expect(within(saved).getByLabelText(screenCopy.assumption.renovation)).toHaveValue('5');
  fireEvent.click(within(saved).getByRole('button', { name: copy.action.cancel }));
  const ask = await screen.findByRole('alertdialog', { name: copy.common.discardTitle });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  fireEvent.click(within(ask).getByRole('button', { name: copy.action.confirm }));
  await dialogClosed();
  expect(panelSection(screenCopy.assumption.title)).toHaveTextContent('20,00');
});

test('saves a sale price per square meter for a city', async () => {
  const { groupId } = await workerGroup();
  openApplication(`/groups/${groupId}/settings`);
  await screen.findByRole('heading', { level: 2, name: screenCopy.assumption.title });
  const panel = await openDialog(
    panelSection(screenCopy.assumption.title),
    screenCopy.assumption.edit,
  );
  typeInto(within(panel).getByLabelText(screenCopy.address.city), SAMPLE_CITY);
  typeInto(within(panel).getByLabelText(screenCopy.address.state), 'to');
  typeInto(within(panel).getByLabelText(screenCopy.address.neighborhood), SAMPLE_NEIGHBORHOOD);
  typeInto(within(panel).getByLabelText(copy.common.pricePerSquareMeter), '2.500,00');
  typeInto(within(panel).getByLabelText(screenCopy.assumption.renovationPerSquareMeter), '300');
  fireEvent.click(within(panel).getByRole('button', { name: copy.action.save }));
  await dialogClosed();
  const saved = await openDialog(
    panelSection(screenCopy.assumption.title),
    screenCopy.assumption.edit,
  );
  expect(within(saved).getAllByLabelText(screenCopy.address.state)).toHaveLength(CITY_ROW_COUNT);
  const [state] = within(saved).getAllByLabelText(screenCopy.address.state);
  expect(state).toHaveValue('TO');
  const [neighborhood] = within(saved).getAllByLabelText(screenCopy.address.neighborhood);
  expect(neighborhood).toHaveValue(SAMPLE_NEIGHBORHOOD);
  const [price] = within(saved).getAllByLabelText(copy.common.pricePerSquareMeter);
  expect(price).toHaveValue('2.500,00');
  expect(within(saved).getByLabelText(screenCopy.assumption.renovationPerSquareMeter)).toHaveValue(
    '300,00',
  );
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('compares the appraisal of a lot with its neighborhood', async () => {
  const { groupId, worker } = await workerGroupWithLots([
    sampleLot({ appraisalValueInCents: APPRAISAL_IN_CENTS, sourceIdentifier: 'one' }),
    sampleLot({ appraisalValueInCents: APPRAISAL_IN_CENTS, sourceIdentifier: 'two' }),
    sampleLot({ appraisalValueInCents: 30_000_000, sourceIdentifier: 'three' }),
  ]);
  const lots = await worker.ports.opportunities.forGroup(groupId);
  const expensive = lots.find((item) => item.lot.sourceIdentifier === 'three');
  openApplication(`/opportunities/${required(expensive?.id)}`);
  await screen.findByRole('heading', { level: 2, name: screenCopy.verdict.title });
  const verdict = panelSection(screenCopy.verdict.title);
  expect(verdict).toHaveTextContent(screenCopy.neighborhood.appraisal);
  expect(verdict).toHaveTextContent(
    `${screenCopy.neighborhood.median} (3 ${screenCopy.neighborhood.lots})`,
  );
  expect(verdict).toHaveTextContent('(+100,00%)');
  expect(verdict).toHaveTextContent(screenCopy.neighborhood.aboveWarning);
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
});

test('warns that the verdicts use the system defaults until the group sets its target', async () => {
  const { groupId } = await workerGroupWithLots([sampleLot()]);
  openApplication(`/groups/${groupId}`);
  await expect(screen.findByText(PAUSED_NOTICE)).resolves.toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  const dialog = await openDialog(document.body, copy.group.target);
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
