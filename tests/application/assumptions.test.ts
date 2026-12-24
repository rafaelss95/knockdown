import { expect, test } from 'vitest';
import type {
  DigestMail,
  GroupAssumptions,
  ListProbe,
  Notifier,
  Person,
  Ports,
  StoredCostLine,
} from '#source/application/ports';
import type { Lot } from '#source/domain/lot';
import type { AuctionStage } from '#source/domain/sale-terms';
import { assumedLotCount } from '#source/application/analysis';
import { defaultAssumptions, emptyAssumptions } from '#source/application/assumptions';
import {
  assumptionSource,
  costTemplate,
  defaultSource,
  TemplateItem,
} from '#source/application/cost-template';
import { runDailyJob, settleTriage } from '#source/application/funnel-automation';
import { undoAutomaticMove } from '#source/application/funnel-moves';
import { archiveLots } from '#source/application/lot-archive';
import {
  createGroup,
  openSearch,
  saveAssumptions,
  saveSearch,
  signIn,
} from '#source/application/people';
import { saveSaleTerms } from '#source/application/sale-terms';
import { saveScenarioInputs, showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import { ActivityKind } from '#source/domain/activity';
import { CostGroup } from '#source/domain/cost-line';
import { SaleType } from '#source/domain/diligence';
import { EvidenceClass } from '#source/domain/evidence';
import { FunnelColumn, MoveReason } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';
import { emptySaleTerms, Occupancy } from '#source/domain/sale-terms';
import { Verdict } from '#source/domain/verdict';
import {
  otherNeighborhood,
  sampleCity,
  sampleGroupName,
  sampleNeighborhood,
} from '#tests/support/fake';
import { importLots, ownerGroup } from '#tests/support/lot-setup';
import { sampleLot } from '#tests/support/ports';

const FAILURE_MESSAGE = 'database unavailable';
const OTHER_GROUP_NAME = 'Outro grupo';
const OTHER_OWNER_EMAIL = 'other@example.test';
const WHOLE_APPRAISAL_IN_BASIS_POINTS = 10_000;
const LOSING_PRICE_IN_CENTS = 13_093_000;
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
const LOW_TARGET_IN_BASIS_POINTS = 1000;
const TYPED_SALE_PRICE_IN_CENTS = 20_000_000;
const LOSING_SHARE_IN_BASIS_POINTS = 5000;
const FIRST_STAGE_PRICE_IN_CENTS = 15_000_000;
const PRICE_PER_SQUARE_METER_IN_CENTS = 250_000;
const NEIGHBORHOOD_PRICE_IN_CENTS = 200_000;
const RENOVATION_PER_SQUARE_METER_IN_CENTS = 30_000;
const URBAN_SALE_PRICE_IN_CENTS = 11_062_500;
const LIST_CHECK_COUNT = 2;
const OK_STATUS = 200;
const SECOND_STAGE_PRICE_IN_CENTS = 7_000_000;
const LEGAL_ADVISORY_IN_BASIS_POINTS = 500;
const DOCUMENTS_IN_CENTS = 50_000;
const EVICTION_IN_CENTS = 300_000;
const EVICTION_FEES_IN_CENTS = 100_000;
const OWN_DOCUMENTS_IN_CENTS = 80_000;

function groupAssumptions(overrides: Partial<GroupAssumptions> = {}): GroupAssumptions {
  return {
    appraisalShareInBasisPoints: WHOLE_APPRAISAL_IN_BASIS_POINTS,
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
    ...overrides,
  };
}

const cityWidePrice = {
  city: sampleCity,
  neighborhood: '',
  pricePerSquareMeterInCents: PRICE_PER_SQUARE_METER_IN_CENTS,
  state: 'TO',
};

async function importedLot(
  assumptions: GroupAssumptions,
  lot: Lot = sampleLot(),
): Promise<ImportedLot> {
  const { group, owner, ports } = await ownerGroup();
  await saveAssumptions(ports, owner, group.id, assumptions);
  await importLots(ports, owner, group.id, [lot], 'list.csv');
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  if (opportunity == null) {
    throw new RangeError('the import creates one lot');
  }
  return { groupId: group.id, opportunityId: opportunity.id, owner, ports };
}

async function lotWithStages(stages: readonly AuctionStage[]): Promise<ImportedLot> {
  const lot = await importedLot(
    groupAssumptions({ targetReturnInBasisPoints: LOW_TARGET_IN_BASIS_POINTS }),
  );
  await saveSaleTerms(lot.ports, lot.owner, lot.opportunityId, {
    ...emptySaleTerms(),
    source: 'Auction notice',
    stages,
  });
  return lot;
}
test('fills every missing input of a new lot from the group assumptions', async () => {
  const { opportunityId, owner, ports } = await importedLot(groupAssumptions());
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  expect(
    analysis.scenario.costLines.every(
      (line) =>
        line.evidence.evidenceClass === EvidenceClass.HYPOTHESIS &&
        line.evidence.source === assumptionSource(),
    ),
  ).toBe(true);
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
  const { analysis } = await showLot(ports, owner, opportunityId, null);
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
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  expect(analysis.judgment.verdict).toBe(Verdict.LOSS);
});

test('judges with the marked system defaults while the group has no assumptions', async () => {
  const { opportunityId, owner, ports } = await importedLot(emptyAssumptions());
  const { analysis } = await showLot(ports, owner, opportunityId, null);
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
  const { opportunityId, owner, ports } = await importedLot(
    emptyAssumptions(),
    sampleLot({ kind: PropertyKind.HOUSE, saleType: SaleType.DIRECT_SALE }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  const lines = analysis.scenario.costLines;
  expect(lineOf(lines, TemplateItem.AUCTIONEER_COMMISSION)?.rateInBasisPoints).toBe(0);
  expect(lineOf(lines, TemplateItem.CONDOMINIUM_FEE)?.amountInCents).toBe(0);
});

test('keeps the cards still while the verdict rests on the default target', async () => {
  const { groupId, opportunityId, owner, ports } = await importedLot(
    emptyAssumptions(),
    sampleLot({ priceInCents: LOSING_PRICE_IN_CENTS }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  expect(analysis.judgment.verdict).toBe(Verdict.LOSS);
  await expect(settleTriage(ports, owner, groupId)).resolves.toBe(0);
  await expect(ports.opportunities.find(opportunityId)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.DISCOVERED,
  });
});

test('leaves the renovation of a plot at zero by default', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    emptyAssumptions(),
    sampleLot({ kind: PropertyKind.LAND, privateAreaInSquareDecimeters: null }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  expect(lineOf(analysis.scenario.costLines, TemplateItem.RENOVATION)?.amountInCents).toBe(0);
  expect(analysis.judgment.verdict).not.toBe(Verdict.INCOMPLETE);
});

test('leaves a lot incomplete when not even the defaults can price it', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    emptyAssumptions(),
    sampleLot({ appraisalValueInCents: null, privateAreaInSquareDecimeters: null }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  expect(analysis.judgment.verdict).toBe(Verdict.INCOMPLETE);
  expect(analysis.judgment.missingInputs.length).toBeGreaterThan(0);
});

test('stores the assumptions, logs the change, and refuses negative values', async () => {
  const { group, owner, ports } = await ownerGroup();
  await saveAssumptions(ports, owner, group.id, groupAssumptions());
  await expect(ports.groups.find(group.id)).resolves.toMatchObject({
    assumptions: groupAssumptions(),
  });
  await expect(ports.activities.recent(group.id, 1)).resolves.toMatchObject([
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

function lineOf(lines: readonly StoredCostLine[], item: TemplateItem): StoredCostLine | null {
  const index = costTemplate().findIndex((line) => line.item === item);
  return lines[index] ?? null;
}

type ImportedLot = { groupId: string; opportunityId: string; owner: Person; ports: Ports };

test('the daily job discards a lot that loses money and a member can undo it', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({ appraisalShareInBasisPoints: LOSING_SHARE_IN_BASIS_POINTS }),
  );
  await expect(runDailyJob(ports)).resolves.toEqual({ failures: [] });
  await expect(ports.opportunities.find(opportunityId)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.DISCARDED,
  });
  await expect(
    ports.activities.latest(opportunityId, ActivityKind.CARD_MOVED),
  ).resolves.toMatchObject({ detail: { reason: MoveReason.VERDICT_LOSS } });
  await expect(undoAutomaticMove(ports, owner, opportunityId)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.DISCOVERED,
    isHeld: true,
  });
  await runDailyJob(ports);
  await expect(ports.opportunities.find(opportunityId)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.DISCOVERED,
  });
});

test('brings a lot the verdict discarded back and moves a worthwhile lot to analysis', async () => {
  const { groupId, opportunityId, owner, ports } = await importedLot(
    groupAssumptions({ appraisalShareInBasisPoints: LOSING_SHARE_IN_BASIS_POINTS }),
  );
  await runDailyJob(ports);
  await saveAssumptions(
    ports,
    owner,
    groupId,
    groupAssumptions({ targetReturnInBasisPoints: LOW_TARGET_IN_BASIS_POINTS }),
  );
  await expect(settleTriage(ports, owner, groupId)).resolves.toBe(1);
  await expect(ports.opportunities.find(opportunityId)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.IN_ANALYSIS,
  });
  const moves = await ports.activities.forOpportunity(opportunityId);
  expect(
    moves
      .filter((activity) => activity.kind === ActivityKind.CARD_MOVED)
      .map((activity) => activity.detail.reason),
  ).toEqual([MoveReason.VERDICT_WORTHWHILE, MoveReason.VERDICT_RECOVERED, MoveReason.VERDICT_LOSS]);
  await expect(settleTriage(ports, owner, groupId)).resolves.toBe(0);
});

test('judges every upcoming auction stage and heads with the cheapest one', async () => {
  const { opportunityId, owner, ports } = await lotWithStages([
    { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-11-30' },
    { minimumPriceInCents: FIRST_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-20' },
    { minimumPriceInCents: null, startsAt: null, startsOn: '2026-12-27' },
    { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2027-01-05' },
  ]);
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  expect(analysis.stageJudgments.map((stage) => [stage.startsOn, stage.judgment.verdict])).toEqual([
    ['2026-12-20', Verdict.LOSS],
    ['2027-01-05', Verdict.WORTHWHILE],
  ]);
  expect(analysis.judgment).toMatchObject({
    bidInCents: SECOND_STAGE_PRICE_IN_CENTS,
    verdict: Verdict.WORTHWHILE,
  });
  expect(analysis.stageWait).toEqual({
    gapInCents: FIRST_STAGE_PRICE_IN_CENTS - (analysis.judgment.maximumBidInCents ?? 0),
    nextStageNumber: analysis.stageJudgments[0]?.stageNumber,
    worthwhileStageNumber: analysis.stageJudgments[1]?.stageNumber,
    worthwhileStartsAt: null,
    worthwhileStartsOn: '2027-01-05',
  });
  expect(analysis.stageWait?.gapInCents).toBeGreaterThan(0);
});

test('estimates the sale price and the renovation from the area of the lot', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({
      cityPrices: [
        {
          city: ` ${sampleCity.toLowerCase()} `,
          neighborhood: '',
          pricePerSquareMeterInCents: PRICE_PER_SQUARE_METER_IN_CENTS,
          state: 'to',
        },
      ],
      renovationPerSquareMeterInCents: RENOVATION_PER_SQUARE_METER_IN_CENTS,
    }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  expect({
    renovation: analysis.scenario.costLines.find((line) => line.group === CostGroup.RENOVATION)
      ?.amountInCents,
    salePrice: analysis.scenario.salePriceInCents,
  }).toEqual({ renovation: 1_327_500, salePrice: URBAN_SALE_PRICE_IN_CENTS });
});

test('prices rural lots and parking spaces without the urban price per square meter', async () => {
  for (const kind of [PropertyKind.PARKING_SPACE, PropertyKind.RURAL]) {
    const { opportunityId, owner, ports } = await importedLot(
      groupAssumptions({
        cityPrices: [cityWidePrice],
        renovationPerSquareMeterInCents: RENOVATION_PER_SQUARE_METER_IN_CENTS,
      }),
      sampleLot({ kind }),
    );
    const { analysis } = await showLot(ports, owner, opportunityId, null);
    expect(lineOf(analysis.scenario.costLines, TemplateItem.RENOVATION)?.amountInCents).toBe(
      RENOVATION_IN_CENTS,
    );
    expect(analysis.scenario.salePriceInCents).not.toBe(URBAN_SALE_PRICE_IN_CENTS);
  }
});

test('keeps the appraisal estimate when it is lower or the lot has no area', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({
      appraisalShareInBasisPoints: LOSING_SHARE_IN_BASIS_POINTS,
      cityPrices: [cityWidePrice],
    }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  expect(analysis.scenario).toMatchObject({ salePriceInCents: 6_546_500 });
});

test('refuses a city price without a two-letter state', async () => {
  const { group, owner, ports } = await ownerGroup();
  await expect(
    saveAssumptions(
      ports,
      owner,
      group.id,
      groupAssumptions({
        cityPrices: [
          { city: sampleCity, neighborhood: '', pricePerSquareMeterInCents: 1, state: 'Tocantins' },
        ],
      }),
    ),
  ).rejects.toThrow(ValidationError);
});

test('the daily job counts the worthwhile lots and e-mails the summary to every member', async () => {
  const { groupId, opportunityId, ports } = await lotWithStages([
    { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-12' },
  ]);
  const { mails, notifier } = recordingNotifier(ports);
  await runDailyJob({ ...ports, notifier });
  await expect(ports.activities.recent(groupId, 1)).resolves.toMatchObject([
    { detail: { emailed: 1, worthwhile: 1 }, kind: ActivityKind.DAILY_RUN },
  ]);
  expect(mails).toMatchObject([
    {
      digest: {
        auctions: [{ opportunityId, startsOn: '2026-12-12', verdict: Verdict.WORTHWHILE }],
        belowTargetCount: 0,
        worthwhile: [{ opportunityId }],
      },
      groupName: sampleGroupName,
      recipients: ['owner@example.test'],
    },
  ]);
});

test('the daily job sends the summary once a day, even when it runs again', async () => {
  const { ports } = await lotWithStages([
    { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-12' },
  ]);
  const { mails, notifier } = recordingNotifier(ports);
  await runDailyJob({ ...ports, notifier });
  await runDailyJob({ ...ports, notifier });
  expect(mails).toHaveLength(1);
});

test('the daily job goes on to the next group when one group fails', async () => {
  const { groupId, ports } = await importedLot(emptyAssumptions());
  const failing = await createGroup(
    ports,
    await signIn(ports, OTHER_OWNER_EMAIL),
    OTHER_GROUP_NAME,
  );
  const result = await runDailyJob({
    ...ports,
    opportunities: {
      ...ports.opportunities,
      forGroup: async (id) => {
        if (id === failing.id) {
          throw new Error(FAILURE_MESSAGE);
        }
        return ports.opportunities.forGroup(id);
      },
    },
  });
  expect(result.failures).toEqual([{ groupId: failing.id, message: FAILURE_MESSAGE }]);
  await expect(ports.activities.recent(groupId, 1)).resolves.toMatchObject([
    { kind: ActivityKind.DAILY_RUN },
  ]);
});

test('the daily job sends nothing when no lot is worth buying', async () => {
  const { groupId, ports } = await importedLot(emptyAssumptions());
  const mails: DigestMail[] = [];
  await runDailyJob({
    ...ports,
    notifier: {
      ...ports.notifier,
      sendDigest: async (mail) => {
        mails.push(mail);
        return 1;
      },
    },
  });
  expect(mails).toEqual([]);
  await expect(ports.activities.recent(groupId, 1)).resolves.toMatchObject([
    { detail: { emailed: 0, worthwhile: 0 } },
  ]);
});

test('the daily job checks the CAIXA list of every state in the saved search', async () => {
  const { groupId, owner, ports } = await importedLot(emptyAssumptions());
  await saveSearch(ports, owner, groupId, { ...openSearch(), states: ['TO', 'PI'] });
  const checked: string[] = [];
  const listProbe: ListProbe = {
    check: async (state) => {
      checked.push(state);
      return { httpStatus: OK_STATUS, isAvailable: state === 'TO' };
    },
  };
  await runDailyJob({ ...ports, listProbe });
  expect(checked).toEqual(['TO', 'PI']);
  const feed = await ports.activities.feed(groupId, [ActivityKind.LIST_CHECKED], LIST_CHECK_COUNT);
  expect(feed.map((activity) => activity.detail)).toEqual([
    { httpStatus: OK_STATUS, isAvailable: 0, state: 'PI' },
    { httpStatus: OK_STATUS, isAvailable: 1, state: 'TO' },
  ]);
});

test('prefers the price of the neighborhood of the lot over the price of its city', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({
      cityPrices: [
        cityWidePrice,
        { ...cityWidePrice, neighborhood: otherNeighborhood, pricePerSquareMeterInCents: 1 },
        {
          ...cityWidePrice,
          neighborhood: ` ${sampleNeighborhood.toLowerCase()} `,
          pricePerSquareMeterInCents: NEIGHBORHOOD_PRICE_IN_CENTS,
        },
      ],
    }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  expect(analysis.scenario).toMatchObject({ salePriceInCents: 8_850_000 });
});

test('falls back to the price of the city when the neighborhood has none', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({
      cityPrices: [
        {
          city: sampleCity,
          neighborhood: otherNeighborhood,
          pricePerSquareMeterInCents: 1,
          state: 'TO',
        },
        cityWidePrice,
      ],
    }),
  );
  const { analysis } = await showLot(ports, owner, opportunityId, null);
  expect(analysis.scenario).toMatchObject({ salePriceInCents: 11_062_500 });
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
    const { analysis } = await showLot(ports, owner, opportunityId, null);
    const amounts: Record<string, number | null> = {};
    for (const line of analysis.scenario.costLines) {
      amounts[line.label] = line.rateInBasisPoints ?? line.amountInCents;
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
  const { groupId } = (await ports.opportunities.find(opportunityId)) ?? { groupId: '' };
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

function recordingNotifier(ports: Ports): RecordingNotifier {
  const mails: DigestMail[] = [];
  const notifier: Notifier = {
    ...ports.notifier,
    sendDigest: async (mail) => {
      mails.push(mail);
      return mail.recipients.length;
    },
  };
  return { mails, notifier };
}

type RecordingNotifier = { mails: DigestMail[]; notifier: Notifier };
