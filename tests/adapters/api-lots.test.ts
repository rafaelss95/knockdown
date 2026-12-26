import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import type { ImportPartView } from '#source/contract/api';
import { HttpResponseStatus } from '#source/adapters/http/responses';
import { runDailyJob } from '#source/application/funnel-automation';
import { lotViewSchema } from '#source/application/scenario-editing';
import {
  dossierViewSchema,
  importPartViewSchema,
  importResultViewSchema,
  simulationViewSchema,
} from '#source/contract/api';
import { decodeListFile, HEAD_LINE_COUNT } from '#source/contract/list-import';
import { totalOf } from '#source/domain/total';
import { repositoryRoot } from '#tests/repository-root';
import { apiClient, HOUSE_PRICE_IN_CENTS, jsonOf, newGroupPath } from '#tests/support/api-client';
import { sampleCity } from '#tests/support/fake';
import { lotClient, newLotPath, problemsOf } from '#tests/support/lot-client';
import { testPorts } from '#tests/support/ports';
import { required } from '#tests/support/required';

const OUT_OF_RANGE_FLOOR_NUMBER = 100;
const SIMULATED_BID_IN_CENTS = 5_000_000;
const PLANNED_BID_IN_CENTS = 7_855_678;
const SALE_PRICE_IN_CENTS = 13_500_000;
const MONTHS_TO_SALE = 12;
const RENOVATION_IN_CENTS = 500_000;
const COMMISSION_IN_BASIS_POINTS = 500;
const PRINCIPAL_IN_CENTS = 120_000;
const INTEREST_IN_CENTS = 6000;
const DEBT_YEAR = 2025;
const CONFIRMED_PRICE_IN_CENTS = 8_500_000;
const STAGE_PRICE_IN_CENTS = 7_855_678;
const PART_LINE_COUNT = 3;
const REJECTED_LINE_NUMBER = 8;

test('creates a lot by hand and reads it, a simulation, the dossier, and the cost sheet', async () => {
  const client = apiClient(testPorts());
  const groupPath = await newGroupPath(client);
  const lotPath = await newLotPath(client, groupPath);
  const view = await jsonOf(lotViewSchema, client.get(lotPath));
  expect(view.opportunity.lot).toMatchObject({
    city: sampleCity,
    priceInCents: HOUSE_PRICE_IN_CENTS,
    state: 'TO',
  });
  const simulated = await jsonOf(
    simulationViewSchema,
    client.get(`${lotPath}/simulation?bid=${String(SIMULATED_BID_IN_CENTS)}`),
  );
  expect(simulated.analysis.bidInCents).toBe(SIMULATED_BID_IN_CENTS);
  await expect(problemsOf(client.get(`${lotPath}/simulation?bid=lots`))).resolves.toStrictEqual([
    'bid',
  ]);
  await expect(problemsOf(client.get(`${lotPath}/simulation?bid=-1`))).resolves.toStrictEqual([
    'bid',
  ]);
  const dossier = await jsonOf(dossierViewSchema, client.get(`${lotPath}/dossier`));
  expect(dossier.generatedBy).toBe('owner');
  expect(dossier.lot.opportunity.id).toBe(view.opportunity.id);
  const csv = await client.get(`${lotPath}/costs.csv`);
  expect(csv.headers.get('Content-Type')).toContain('text/csv');
  await expect(csv.text()).resolves.toContain('label,group,kind,timing,evidence,source,amount');
  await expect(
    problemsOf(client.post(`${groupPath}/opportunities`, { address: 'x', state: 'Tocantins' })),
  ).resolves.toStrictEqual(['state']);
  await expect(
    problemsOf(
      client.post(`${groupPath}/opportunities`, {
        address: 'x',
        floorNumber: OUT_OF_RANGE_FLOOR_NUMBER,
        state: 'TO',
      }),
    ),
  ).resolves.toStrictEqual(['floor']);
});

test('edits the scenario', async () => {
  const { client, lotPath } = await lotClient();
  const planned = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/scenario`, {
      monthsToSale: MONTHS_TO_SALE,
      plannedBidInCents: PLANNED_BID_IN_CENTS,
      salePriceEvidence: { evidenceClass: 'hypothesis', source: 'Group estimate' },
      salePriceInCents: SALE_PRICE_IN_CENTS,
      targetProfitInCents: null,
    }),
  );
  expect(planned.analysis.scenario).toMatchObject({
    monthsToSale: MONTHS_TO_SALE,
    plannedBidInCents: PLANNED_BID_IN_CENTS,
    salePriceEvidence: { evidenceClass: 'hypothesis', source: 'Group estimate' },
    targetProfitInCents: 0,
  });
});

test('adds, changes, and removes a line of the cost sheet', async () => {
  const { client, lotPath } = await lotClient();
  const fixed = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/cost-lines`, {
      amountInCents: RENOVATION_IN_CENTS,
      evidence: { evidenceClass: 'hypothesis', source: 'Builder' },
      group: 'renovation',
      isItemized: false,
      kind: 'fixed',
      label: 'Paint',
      rateInBasisPoints: COMMISSION_IN_BASIS_POINTS,
      timing: 'before-sale',
    }),
  );
  const paint = fixed.analysis.scenario.costLines.find((line) => line.label === 'Paint');
  expect(paint).toMatchObject({ amountInCents: RENOVATION_IN_CENTS, rateInBasisPoints: null });
  const rated = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/cost-lines/${required(paint?.id)}`, {
      amountInCents: RENOVATION_IN_CENTS,
      kind: 'percentage-of-bid',
      label: 'Broker',
      rateInBasisPoints: COMMISSION_IN_BASIS_POINTS,
    }),
  );
  expect(rated.analysis.scenario.costLines.find((line) => line.id === paint?.id)).toMatchObject({
    amountInCents: null,
    evidence: { evidenceClass: 'hypothesis', source: '' },
    group: 'acquisition',
    label: 'Broker',
    rateInBasisPoints: COMMISSION_IN_BASIS_POINTS,
    timing: 'before-sale',
  });
  const removed = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/cost-lines/${required(paint?.id)}/remove`, {}),
  );
  expect(removed.analysis.scenario.costLines.some((line) => line.id === paint?.id)).toBe(false);
  await expect(
    problemsOf(client.post(`${lotPath}/cost-lines`, { label: 1 })),
  ).resolves.toStrictEqual(['request-body']);
  await expect(
    problemsOf(client.post(`${lotPath}/cost-lines`, { evidence: 'hypothesis' })),
  ).resolves.toStrictEqual(['request-body']);
});

test('records the documents and an answer of the checklist', async () => {
  const { client, lotPath } = await lotClient();
  const linked = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/documents`, {
      noticeLink: 'https://example.test/notice.pdf',
      propertyRecordLink: 'https://example.test/record.pdf',
    }),
  );
  expect(linked.opportunity.noticeLink).toBe('https://example.test/notice.pdf');
  const answered = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/checklist`, {
      answerStatus: 'clear',
      item: 'liens',
      note: 'None found',
      source: 'Record',
    }),
  );
  expect(answered.analysis.checklistAnswers).toContainEqual(
    expect.objectContaining({ answerStatus: 'clear', item: 'liens' }),
  );
  await expect(
    problemsOf(client.post(`${lotPath}/checklist`, { answerStatus: 'clear', item: 'x' })),
  ).resolves.toStrictEqual(['checklist']);
});

test('records and removes a debt', async () => {
  const { client, lotPath } = await lotClient();
  const debtFields = {
    description: 'Unpaid tax',
    interestInCents: INTEREST_IN_CENTS,
    kind: 'municipal-property-tax',
    payer: 'buyer',
    paymentStatus: 'open',
    principalInCents: PRINCIPAL_IN_CENTS,
    referenceDate: '2026-12-08',
    source: 'City hall portal',
    year: DEBT_YEAR,
  };
  const indebted = await jsonOf(lotViewSchema, client.post(`${lotPath}/debts`, debtFields));
  const [stored] = indebted.analysis.debts;
  expect(stored?.debt).toMatchObject({ fineInCents: 0, principalInCents: PRINCIPAL_IN_CENTS });
  await expect(
    problemsOf(client.post(`${lotPath}/debts`, { ...debtFields, kind: 'parking-ticket' })),
  ).resolves.toStrictEqual(['debt']);
  await expect(
    problemsOf(client.post(`${lotPath}/debts`, { ...debtFields, principalInCents: null })),
  ).resolves.toStrictEqual(['debt-amounts']);
  const cleared = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/debts/${required(stored?.id)}/remove`, {}),
  );
  expect(cleared.analysis.debts).toStrictEqual([]);
});

test('records the value of a field and refuses one it cannot read', async () => {
  const { client, lotPath } = await lotClient();
  const confirmed = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/fields`, {
      evidence: { evidenceClass: 'confirmed', source: 'Auction notice' },
      field: 'price',
      value: CONFIRMED_PRICE_IN_CENTS,
    }),
  );
  expect(confirmed.opportunity.lot.priceInCents).toBe(CONFIRMED_PRICE_IN_CENTS);
  const retyped = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/fields`, {
      evidence: { evidenceClass: 'reported', source: '' },
      field: 'sale-type',
      value: 'extrajudicial',
    }),
  );
  expect(retyped.opportunity.lot.saleType).toBe('extrajudicial');
  const fieldProblems = await Promise.all([
    problemsOf(
      client.post(`${lotPath}/fields`, {
        evidence: { evidenceClass: 'confirmed' },
        field: 'color',
      }),
    ),
    problemsOf(
      client.post(`${lotPath}/fields`, {
        evidence: { evidenceClass: 'reported' },
        field: 'price',
        value: 'cheap',
      }),
    ),
    problemsOf(
      client.post(`${lotPath}/fields`, {
        evidence: { evidenceClass: 'reported' },
        field: 'sale-type',
        value: 'raffle',
      }),
    ),
  ]);
  expect(fieldProblems).toStrictEqual([['field'], ['value-kind'], ['value-kind']]);
});

test('records the sale terms', async () => {
  const { client, lotPath } = await lotClient();
  const terms = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/sale-terms`, {
      auctioneer: 'Licensed auctioneer',
      commissionRule: '5% of the bid',
      declaredDebts: "Condominium debts are the buyer's",
      fgtsAcceptance: 'pending',
      financingAcceptance: 'refused',
      occupancy: 'occupied',
      paymentRules: 'Cash in 24 hours',
      source: 'Auction notice',
      stages: [
        { minimumPriceInCents: STAGE_PRICE_IN_CENTS, startsAt: '14:30', startsOn: '2026-12-30' },
        { minimumPriceInCents: null, startsAt: null, startsOn: '' },
      ],
    }),
  );
  expect(terms.saleTerms.stages).toStrictEqual([
    { minimumPriceInCents: STAGE_PRICE_IN_CENTS, startsAt: '14:30', startsOn: '2026-12-30' },
  ]);
  await expect(
    problemsOf(client.post(`${lotPath}/sale-terms`, { fgtsAcceptance: 'maybe' })),
  ).resolves.toStrictEqual(['sale-terms']);
});

test('records a professional review', async () => {
  const { client, lotPath } = await lotClient();
  const reviewed = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/reviews`, {
      profession: 'lawyer',
      professionalName: 'Ana Souza',
      registrationNumber: 'OAB/TO 1234',
      reviewedOn: '2026-12-08',
      scope: 'Company structure fits the notice',
      subjects: ['purchase-structure', 'liens'],
    }),
  );
  expect(reviewed.analysis.reviews).toHaveLength(1);
  await expect(
    problemsOf(client.post(`${lotPath}/reviews`, { profession: 'astrologer' })),
  ).resolves.toStrictEqual(['profession']);
  await expect(
    problemsOf(client.post(`${lotPath}/reviews`, { profession: 'lawyer', subjects: ['weather'] })),
  ).resolves.toStrictEqual(['request-body']);
});

test('votes and moves the card', async () => {
  const ports = testPorts();
  const { client, lotPath } = await lotClient(ports);
  const voted = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/votes`, { choice: 'for', subject: 'triage' }),
  );
  expect(voted.opportunity.funnelColumn).toBe('in-analysis');
  await expect(
    problemsOf(client.post(`${lotPath}/votes`, { choice: 'maybe', subject: 'triage' })),
  ).resolves.toStrictEqual(['vote']);
  const moveProblems = await Promise.all([
    problemsOf(client.post(`${lotPath}/move`, { reason: '', to: 'in-analysis' })),
    problemsOf(client.post(`${lotPath}/move`, { reason: '', to: 'nowhere' })),
  ]);
  expect(moveProblems).toStrictEqual([['same-column'], ['column']]);
  await client.post(`${lotPath}/documents`, {
    noticeLink: 'https://example.test/notice.pdf',
    propertyRecordLink: 'https://example.test/record.pdf',
  });
  await runDailyJob(ports);
  const undone = await jsonOf(lotViewSchema, client.post(`${lotPath}/move/undo`, {}));
  expect(undone.opportunity.isHeld).toBe(true);
  const repeated = await client.post(`${lotPath}/move/undo`, {});
  expect(repeated.status).toBe(HttpResponseStatus.BAD_REQUEST);
  const resumed = await jsonOf(lotViewSchema, client.post(`${lotPath}/move/resume`, {}));
  expect(resumed.opportunity.funnelColumn).toBe('diligence');
  const discarded = await jsonOf(
    lotViewSchema,
    client.post(`${lotPath}/move`, { reason: 'Too expensive', to: 'discarded' }),
  );
  expect(discarded.opportunity.funnelColumn).toBe('discarded');
});

test('imports a list through the API and ends it with the result', async () => {
  const client = apiClient(testPorts());
  const groupPath = await newGroupPath(client);
  const file = readFileSync(join(repositoryRoot(), 'tests', 'fixtures', 'caixa-list-to.csv'));
  const lines = decodeListFile(file).split(/\r?\n/u);
  const head = lines.slice(0, HEAD_LINE_COUNT);
  const parts: ImportPartView[] = [];
  for (let start = 0; start < lines.length; start += PART_LINE_COUNT) {
    const partLines = lines.slice(start, start + PART_LINE_COUNT);
    parts.push(
      await jsonOf(
        importPartViewSchema,
        client.post(`${groupPath}/import/parts`, {
          firstLineNumber: start + 1,
          head,
          lines: partLines,
          origin: 'list-to.csv',
        }),
      ),
    );
  }
  const created = totalOf(parts.map((part) => part.created));
  const finished = await jsonOf(
    importResultViewSchema,
    client.post(`${groupPath}/import/finish`, {
      changed: 0,
      created,
      listedIdentifiers: parts.flatMap((part) => part.listedIdentifiers),
      origin: 'list-to.csv',
      rejectedRows: parts.flatMap((part) => part.rejectedRows),
      skipped: 0,
      states: ['TO'],
      unchanged: 0,
    }),
  );
  expect(finished.summary).toMatchObject({ created, delisted: 0 });
  expect(finished.rejectedRows).toStrictEqual([
    { lineNumber: REJECTED_LINE_NUMBER, problem: 'missing-identifier' },
  ]);
});

test('refuses to end an import with a report it cannot read', async () => {
  const client = apiClient(testPorts());
  const groupPath = await newGroupPath(client);
  const finishProblems = await Promise.all([
    problemsOf(
      client.post(`${groupPath}/import/finish`, { origin: 'x.csv', states: ['Tocantins'] }),
    ),
    problemsOf(
      client.post(`${groupPath}/import/finish`, {
        changed: 0,
        created: 0,
        origin: 'x.csv',
        rejectedRows: [{ lineNumber: 0, problem: 'missing-identifier' }],
        skipped: 0,
        unchanged: 0,
      }),
    ),
    problemsOf(
      client.post(`${groupPath}/import/finish`, {
        changed: -1,
        created: 0,
        origin: 'x.csv',
        skipped: 0,
        unchanged: 0,
      }),
    ),
  ]);
  expect(finishProblems).toStrictEqual([['list-report'], ['list-report'], ['list-report']]);
});
