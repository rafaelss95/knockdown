import { expect, test } from 'vitest';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { costTemplate } from '#source/application/cost-template';
import { signIn } from '#source/application/people';
import {
  removeCostLine,
  saveCostLine,
  saveScenarioInputs,
  showLot,
  simulateBid,
} from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { CostLineKind } from '#source/domain/cost-line';
import { EvidenceClass } from '#source/domain/evidence';
import { BindingLimit } from '#source/domain/group';
import { TaskKind } from '#source/domain/tasks';
import { referenceDeal } from '#tests/support/deal-setup';
import { importedLot } from '#tests/support/lot-setup';
import { aggregateLine, costLine, REFERENCE_BID_IN_CENTS } from '#tests/support/reference-example';
import { required } from '#tests/support/required';

const FIRST_LINE = 'Paint';
const FIXED_COST_IN_CENTS = 100_000;
const SECOND_LINE = 'Floor';
const WHOLE_RATE_IN_BASIS_POINTS = 10_000;
const PLAN_BID_IN_CENTS = 5_642_589;

test('opens a new lot with the cost template filled from the system defaults', async () => {
  const { opportunity, owner, ports } = await importedLot();
  const view = await showLot(ports, owner, opportunity.id);
  expect(view.analysis.evaluation.result).not.toBeNull();
  expect(view.analysis.scenario.costLines.map((line) => line.label)).toStrictEqual(
    costTemplate().map((line) => line.label),
  );
  expect(view.analysis.tasks.map((task) => task.kind)).toStrictEqual([
    TaskKind.ADD_NOTICE_LINK,
    TaskKind.ADD_PROPERTY_RECORD_LINK,
    TaskKind.RECORD_AUCTION_DATES,
    TaskKind.CHECK_PROPERTY_TAX,
    TaskKind.REQUEST_REVIEW,
    TaskKind.REQUEST_REVIEW,
  ]);
  expect(view.versions).toHaveLength(1);
  const again = await showLot(ports, owner, opportunity.id);
  expect(again.analysis.scenario.costLines.map((line) => line.id)).toStrictEqual(
    view.analysis.scenario.costLines.map((line) => line.id),
  );
});

test('reproduces the reference deal through the use cases', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  const view = await showLot(ports, first, opportunity.id);
  expect(view.analysis.evaluation.result).toMatchObject({
    profitInCents: 2_286_911,
    returnOnBidInBasisPoints: 2911,
    returnOnTotalCostInBasisPoints: 2040,
    totalCostInCents: 11_213_089,
  });
  expect(view.analysis.groupPlan).toMatchObject({
    bindingLimit: BindingLimit.POCKET,
    groupBidCeilingInCents: PLAN_BID_IN_CENTS,
    pocketCeilingInCents: 9_000_000,
  });
  expect(view.analysis.ceilingInCents).toBe(PLAN_BID_IN_CENTS);
  expect(view.analysis.breakEven).toStrictEqual({
    bidLimitInCents: 10_142_589,
    costRiseInBasisPoints: 6812,
    saleDropInBasisPoints: 1694,
  });
  const simulated = await simulateBid(ports, first, opportunity.id, REFERENCE_BID_IN_CENTS + 1);
  expect(simulated.bidInCents).toBe(REFERENCE_BID_IN_CENTS + 1);
});

test('edits and removes cost lines and refuses invalid input', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await saveCostLine(ports, first, opportunity.id, {
    costLineId: null,
    line: costLine({ amountInCents: FIXED_COST_IN_CENTS, label: 'Paint' }),
  });
  const withPaint = await ports.scenarios.find(opportunity.id);
  const added = withPaint?.costLines.at(-1);
  await saveCostLine(ports, first, opportunity.id, {
    costLineId: required(added?.id),
    line: costLine({ amountInCents: FIXED_COST_IN_CENTS, label: 'Paint and floor' }),
  });
  const edited = await ports.scenarios.find(opportunity.id);
  expect(edited?.costLines.at(-1)?.label).toBe('Paint and floor');
  await removeCostLine(ports, first, opportunity.id, required(added?.id));
  const removed = await ports.scenarios.find(opportunity.id);
  expect(removed?.costLines).toHaveLength(1);
  await expect(
    saveCostLine(ports, first, opportunity.id, {
      costLineId: null,
      line: costLine({
        amountInCents: -1,
        evidence: { evidenceClass: EvidenceClass.CONFIRMED, source: '' },
        label: ' ',
      }),
    }),
  ).rejects.toThrow(ValidationError);
  await expect(
    saveScenarioInputs(ports, first, opportunity.id, {
      monthsToSale: Number.NaN,
      plannedBidInCents: -1,
      salePriceEvidence: { evidenceClass: EvidenceClass.CONFIRMED, source: '' },
      salePriceInCents: null,
      targetProfitInCents: Number.NaN,
    }),
  ).rejects.toThrow(ValidationError);
});

test('keeps the cost lines two partners save at the same time', async () => {
  const { first, opportunity, ports, second } = await referenceDeal();
  const before = await ports.scenarios.find(opportunity.id);
  const stored = required(before);
  await Promise.all([
    saveCostLine(ports, first, opportunity.id, {
      costLineId: null,
      line: costLine({ amountInCents: FIXED_COST_IN_CENTS, label: FIRST_LINE }),
    }),
    saveCostLine(ports, second, opportunity.id, {
      costLineId: null,
      line: costLine({ amountInCents: FIXED_COST_IN_CENTS, label: SECOND_LINE }),
    }),
    saveScenarioInputs(ports, first, opportunity.id, {
      monthsToSale: required(before?.monthsToSale),
      plannedBidInCents: PLAN_BID_IN_CENTS,
      salePriceEvidence: stored.salePriceEvidence,
      salePriceInCents: required(before?.salePriceInCents),
      targetProfitInCents: required(before?.targetProfitInCents),
    }),
  ]);
  const after = await ports.scenarios.find(opportunity.id);
  expect(after?.costLines.map((line) => line.label)).toStrictEqual([
    ...stored.costLines.map((line) => line.label),
    FIRST_LINE,
    SECOND_LINE,
  ]);
  expect(after?.plannedBidInCents).toBe(PLAN_BID_IN_CENTS);
});

test('refuses to edit a cost line that is gone', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await expect(
    saveCostLine(ports, first, opportunity.id, {
      costLineId: 'missing',
      line: costLine({ label: FIRST_LINE }),
    }),
  ).rejects.toThrow(AbsentResourceError);
});

test('refuses a cost rate above 100 percent', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  const rate = costLine({
    kind: CostLineKind.PERCENTAGE_OF_BID,
    rateInBasisPoints: WHOLE_RATE_IN_BASIS_POINTS + 1,
  });
  await expect(
    saveCostLine(ports, first, opportunity.id, { costLineId: null, line: rate }),
  ).rejects.toStrictEqual(new ValidationError(['percentage']));
  await expect(
    saveCostLine(ports, first, opportunity.id, {
      costLineId: null,
      line: { ...rate, rateInBasisPoints: -1 },
    }),
  ).rejects.toStrictEqual(new ValidationError(['percentage']));
});

test('hides a lot from people outside its group', async () => {
  const { opportunity, ports } = await referenceDeal();
  const stranger = await signIn(ports, 'stranger@example.test');
  await expect(showLot(ports, stranger, opportunity.id)).rejects.toThrow(AbsentResourceError);
});

test('refuses to mark the aggregate itself as an itemized part', async () => {
  const { first, opportunity, ports } = await referenceDeal();
  await expect(
    saveCostLine(ports, first, opportunity.id, {
      costLineId: null,
      line: { ...aggregateLine(), isItemized: true },
    }),
  ).rejects.toStrictEqual(new ValidationError(['itemized-kind']));
});
