import { expect, test } from 'vitest';
import type { GroupAssumptions, StoredCostLine } from '#source/application/stored-records';
import { defaultAssumptions, emptyAssumptions } from '#source/application/assumptions';
import { assumptionSource, defaultSource, TemplateItem } from '#source/application/cost-template';
import { settleTriage } from '#source/application/funnel-automation';
import { archiveLots } from '#source/application/lot-archive';
import { assumedLotCount } from '#source/application/lot-records';
import { openSearch, saveAssumptions, saveSearch } from '#source/application/people';
import { saveSaleTerms } from '#source/application/sale-terms';
import { saveScenarioInputs, showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { FunnelColumn } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { emptySaleTerms, Occupancy } from '#source/domain/sale-terms';
import { Verdict } from '#source/domain/verdict';
import {
  LOW_TARGET_IN_BASIS_POINTS,
  importedLot,
  lotWithStages,
  lineOf,
} from '#tests/support/assumed-lot';
import {
  COMMISSION_IN_BASIS_POINTS,
  groupAssumptions,
  MONTHS_TO_SALE,
  TARGET_RETURN_IN_BASIS_POINTS,
  WHOLE_APPRAISAL_IN_BASIS_POINTS,
} from '#tests/support/assumption-setup';
import { ownerGroup } from '#tests/support/lot-setup';
import { recentActivities } from '#tests/support/recent-activities';
import { required } from '#tests/support/required';

const LOSING_PRICE_IN_CENTS = 13_093_000;
const TYPED_SALE_PRICE_IN_CENTS = 20_000_000;
const LOSING_SHARE_IN_BASIS_POINTS = 5000;
const FIRST_STAGE_PRICE_IN_CENTS = 15_000_000;
const SECOND_STAGE_PRICE_IN_CENTS = 7_000_000;
const LEGAL_ADVISORY_IN_BASIS_POINTS = 500;
const DOCUMENTS_IN_CENTS = 50_000;
const EVICTION_IN_CENTS = 300_000;
const EVICTION_FEES_IN_CENTS = 100_000;
const OWN_DOCUMENTS_IN_CENTS = 80_000;

test('fills every missing input of a new lot from the group assumptions', async () => {
  const { opportunityId, owner, ports } = await importedLot(groupAssumptions());
  const { analysis } = await showLot(ports, owner, opportunityId);
  for (const line of analysis.scenario.costLines) {
    expect(line.evidence).toMatchObject({
      evidenceClass: EvidenceClass.HYPOTHESIS,
      source: assumptionSource(),
    });
  }
  expect(analysis.scenario).toMatchObject({
    monthsToSale: MONTHS_TO_SALE,
    salePriceEvidence: { evidenceClass: EvidenceClass.HYPOTHESIS, source: assumptionSource() },
    salePriceInCents: 13_093_000,
  });
  expect(analysis.evaluation.result).toMatchObject({
    profitInCents: 1_587_295,
    returnOnTotalCostInBasisPoints: 1380,
  });
  expect(analysis.judgment).toMatchObject({
    bidInCents: 7_855_678,
    maximumBidInCents: 7_208_164,
    verdict: Verdict.BELOW_TARGET,
  });
});

test('keeps the values a member typed over the group assumptions', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({ targetReturnInBasisPoints: LOW_TARGET_IN_BASIS_POINTS }),
  );
  await saveScenarioInputs(ports, owner, opportunityId, {
    monthsToSale: null,
    plannedBidInCents: null,
    salePriceEvidence: { evidenceClass: EvidenceClass.REPORTED, source: 'Broker' },
    salePriceInCents: TYPED_SALE_PRICE_IN_CENTS,
    targetProfitInCents: 0,
  });
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect(analysis.scenario).toMatchObject({
    monthsToSale: MONTHS_TO_SALE,
    salePriceInCents: TYPED_SALE_PRICE_IN_CENTS,
  });
  expect(analysis.judgment.verdict).toBe(Verdict.WORTHWHILE);
});

test('calls a lot a loss when the estimated sale price does not cover the costs', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({ appraisalShareInBasisPoints: LOSING_SHARE_IN_BASIS_POINTS }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect(analysis.judgment.verdict).toBe(Verdict.LOSS);
});

test('judges with the marked system defaults while the group has no assumptions', async () => {
  const { opportunityId, owner, ports } = await importedLot(emptyAssumptions());
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect(analysis.usesDefaultTarget).toBe(true);
  expect(analysis.judgment.targetReturnInBasisPoints).toBe(
    defaultAssumptions().targetReturnInBasisPoints,
  );
  expect(analysis.scenario.salePriceEvidence.source).toBe(defaultSource());
  expect(
    analysis.scenario.costLines.every((line) => line.evidence.source === defaultSource()),
  ).toBe(true);
  expect(
    lineOf(analysis.scenario.costLines, TemplateItem.AUCTIONEER_COMMISSION)?.rateInBasisPoints,
  ).toBe(defaultAssumptions().auctioneerCommissionInBasisPoints);
  expect(analysis.scenario.monthsToSale).toBe(defaultAssumptions().monthsToSale);
});

test('skips the commission of a direct sale and the condominium of a house by default', async () => {
  const { opportunityId, owner, ports } = await importedLot(emptyAssumptions(), {
    kind: PropertyKind.HOUSE,
    saleType: SaleType.DIRECT_SALE,
  });
  const { analysis } = await showLot(ports, owner, opportunityId);
  const lines = analysis.scenario.costLines;
  expect(lineOf(lines, TemplateItem.AUCTIONEER_COMMISSION)?.rateInBasisPoints).toBe(0);
  expect(lineOf(lines, TemplateItem.CONDOMINIUM_FEE)?.amountInCents).toBe(0);
});

test('keeps the cards still while the verdict rests on the default target', async () => {
  const { groupId, opportunityId, owner, ports } = await importedLot(emptyAssumptions(), {
    priceInCents: LOSING_PRICE_IN_CENTS,
  });
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect(analysis.judgment.verdict).toBe(Verdict.LOSS);
  await expect(settleTriage(ports, owner, groupId)).resolves.toBe(0);
  await expect(ports.opportunities.find(opportunityId)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.DISCOVERED,
  });
});

test('leaves the renovation of a plot at zero by default', async () => {
  const { opportunityId, owner, ports } = await importedLot(emptyAssumptions(), {
    kind: PropertyKind.LAND,
    privateAreaInSquareDecimeters: null,
  });
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect(lineOf(analysis.scenario.costLines, TemplateItem.RENOVATION)?.amountInCents).toBe(0);
  expect(analysis.judgment.verdict).not.toBe(Verdict.INCOMPLETE);
});

test('leaves a lot incomplete when not even the defaults can price it', async () => {
  const { opportunityId, owner, ports } = await importedLot(emptyAssumptions(), {
    appraisalValueInCents: null,
    privateAreaInSquareDecimeters: null,
  });
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect(analysis.judgment.verdict).toBe(Verdict.INCOMPLETE);
  expect(analysis.judgment.missingInputs.length).toBeGreaterThan(0);
});

test('stores the assumptions, logs the change, and refuses negative values', async () => {
  const { group, owner, ports } = await ownerGroup();
  await saveAssumptions(ports, owner, group.id, groupAssumptions());
  await expect(ports.groups.find(group.id)).resolves.toMatchObject({
    assumptions: groupAssumptions(),
  });
  await expect(recentActivities(ports, group.id, 1)).resolves.toMatchObject([
    { detail: { part: 'assumptions' } },
  ]);
  await expect(
    saveAssumptions(ports, owner, group.id, groupAssumptions({ renovationInCents: -1 })),
  ).rejects.toThrow(ValidationError);
});

test('refuses an assumed percentage above 100 percent', async () => {
  const { group, owner, ports } = await ownerGroup();
  await saveAssumptions(
    ports,
    owner,
    group.id,
    groupAssumptions({ appraisalShareInBasisPoints: WHOLE_APPRAISAL_IN_BASIS_POINTS }),
  );
  for (const name of [
    'appraisalShareInBasisPoints',
    'auctioneerCommissionInBasisPoints',
    'brokerageInBasisPoints',
    'incomeTaxInBasisPoints',
    'legalAdvisoryInBasisPoints',
    'propertyTransferTaxInBasisPoints',
    'targetReturnInBasisPoints',
  ] as const) {
    await expect(
      saveAssumptions(
        ports,
        owner,
        group.id,
        groupAssumptions({ [name]: WHOLE_APPRAISAL_IN_BASIS_POINTS + 1 }),
      ),
    ).rejects.toThrow(new ValidationError(['percentage']));
  }
});

test('refuses a saved search with a discount above 100 percent or a negative price', async () => {
  const { group, owner, ports } = await ownerGroup();
  await expect(
    saveSearch(ports, owner, group.id, {
      ...openSearch(),
      minimumDiscountInBasisPoints: WHOLE_APPRAISAL_IN_BASIS_POINTS + 1,
    }),
  ).rejects.toThrow(new ValidationError(['percentage']));
  await expect(
    saveSearch(ports, owner, group.id, { ...openSearch(), maximumPriceInCents: -1 }),
  ).rejects.toThrow(new ValidationError(['amount']));
  await saveSearch(ports, owner, group.id, {
    ...openSearch(),
    minimumDiscountInBasisPoints: WHOLE_APPRAISAL_IN_BASIS_POINTS,
  });
});

test('judges every upcoming auction stage and heads with the cheapest one', async () => {
  const { opportunityId, owner, ports } = await lotWithStages([
    { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-11-30' },
    { minimumPriceInCents: FIRST_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-20' },
    { minimumPriceInCents: null, startsAt: null, startsOn: '2026-12-27' },
    { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2027-01-05' },
  ]);
  const { analysis } = await showLot(ports, owner, opportunityId);
  expect(
    analysis.stageJudgments.map((stage) => [stage.startsOn, stage.judgment.verdict]),
  ).toStrictEqual([
    ['2026-12-20', Verdict.LOSS],
    ['2027-01-05', Verdict.WORTHWHILE],
  ]);
  expect(analysis.judgment).toMatchObject({
    bidInCents: SECOND_STAGE_PRICE_IN_CENTS,
    verdict: Verdict.WORTHWHILE,
  });
  expect(analysis.stageWait).toStrictEqual({
    gapInCents: FIRST_STAGE_PRICE_IN_CENTS - required(analysis.judgment.maximumBidInCents),
    nextStageNumber: analysis.stageJudgments[0]?.stageNumber,
    worthwhileStageNumber: analysis.stageJudgments[1]?.stageNumber,
    worthwhileStartsAt: null,
    worthwhileStartsOn: '2027-01-05',
  });
  expect(analysis.stageWait?.gapInCents).toBeGreaterThan(0);
});

test('counts the active lots that take a value from the group assumptions', async () => {
  const { groupId, opportunityId, owner, ports } = await importedLot(emptyAssumptions());
  const countOf = async (assumptions: GroupAssumptions): Promise<number> => {
    await saveAssumptions(ports, owner, groupId, assumptions);
    return assumedLotCount(ports, groupId);
  };
  await saveSaleTerms(ports, owner, opportunityId, {
    ...emptySaleTerms(),
    occupancy: Occupancy.VACANT,
    source: 'Auction notice',
  });
  await expect(countOf(emptyAssumptions())).resolves.toBe(0);
  await expect(
    countOf({ ...emptyAssumptions(), evictionInCents: EVICTION_IN_CENTS }),
  ).resolves.toBe(0);
  await expect(
    countOf({
      ...emptyAssumptions(),
      auctioneerCommissionInBasisPoints: COMMISSION_IN_BASIS_POINTS,
    }),
  ).resolves.toBe(1);
  await expect(countOf({ ...emptyAssumptions(), monthsToSale: MONTHS_TO_SALE })).resolves.toBe(1);
  await saveScenarioInputs(ports, owner, opportunityId, {
    monthsToSale: MONTHS_TO_SALE,
    plannedBidInCents: null,
    salePriceEvidence: { evidenceClass: EvidenceClass.REPORTED, source: 'Broker' },
    salePriceInCents: TYPED_SALE_PRICE_IN_CENTS,
    targetProfitInCents: 0,
  });
  await expect(countOf({ ...emptyAssumptions(), monthsToSale: MONTHS_TO_SALE })).resolves.toBe(0);
  await expect(
    countOf({
      ...emptyAssumptions(),
      appraisalShareInBasisPoints: WHOLE_APPRAISAL_IN_BASIS_POINTS,
    }),
  ).resolves.toBe(0);
  await expect(
    countOf({ ...emptyAssumptions(), targetReturnInBasisPoints: TARGET_RETURN_IN_BASIS_POINTS }),
  ).resolves.toBe(1);
  await archiveLots(ports, owner, groupId, [opportunityId]);
  await expect(assumedLotCount(ports, groupId)).resolves.toBe(0);
});

test('counts a lot priced by the appraisal share of the group', async () => {
  const { groupId, ports } = await importedLot({
    ...emptyAssumptions(),
    appraisalShareInBasisPoints: WHOLE_APPRAISAL_IN_BASIS_POINTS,
  });
  await expect(assumedLotCount(ports, groupId)).resolves.toBe(1);
});

test('adds the legal advisor, the documents, and the eviction to every new lot', async () => {
  const { opportunityId, owner, ports } = await importedLot(emptyAssumptions());
  const amountsOf = async (): Promise<Record<string, number | null>> => {
    const { analysis } = await showLot(ports, owner, opportunityId);
    const amounts: Record<string, number | null> = {};
    for (const line of analysis.scenario.costLines) {
      amounts[line.label] = lineValue(line);
    }
    return amounts;
  };
  await expect(amountsOf()).resolves.toMatchObject({
    'Assessoria jurídica': LEGAL_ADVISORY_IN_BASIS_POINTS,
    'Certidões e documentos': DOCUMENTS_IN_CENTS,
    'Custas e notificações da desocupação': EVICTION_FEES_IN_CENTS,
    'Desocupação (acordo ou advogado)': EVICTION_IN_CENTS,
  });
  await saveSaleTerms(ports, owner, opportunityId, {
    ...emptySaleTerms(),
    occupancy: Occupancy.VACANT,
    source: 'Auction notice',
  });
  await expect(amountsOf()).resolves.toMatchObject({
    'Custas e notificações da desocupação': 0,
    'Desocupação (acordo ou advogado)': 0,
  });
  const { groupId } = required(await ports.opportunities.find(opportunityId));
  await saveAssumptions(ports, owner, groupId, {
    ...emptyAssumptions(),
    documentsInCents: OWN_DOCUMENTS_IN_CENTS,
    legalAdvisoryInBasisPoints: 0,
  });
  await expect(amountsOf()).resolves.toMatchObject({
    'Assessoria jurídica': 0,
    'Certidões e documentos': OWN_DOCUMENTS_IN_CENTS,
  });
});

function lineValue(line: StoredCostLine): number | null {
  return line.rateInBasisPoints ?? line.amountInCents;
}
