import { expect, test } from "vitest";
import type { GroupLotsView } from "#source/contract/api.ts";
import type { Activity } from "#source/contract/shared.ts";
import { caixaHeadings } from "#source/adapters/caixa/caixa-format.ts";
import { activityDetail as pageActivityDetail } from "#source/adapters/http/views/activity.ts";
import { rulerGeometry as pageRulerGeometry } from "#source/adapters/http/views/ruler.ts";
import { activityDetail } from "#source/client/activity.ts";
import { rulerGeometry } from "#source/client/ruler-geometry.ts";
import { RowProblem } from "#source/contract/list-import.ts";
import { ActivityKind, DealChange, LinkKind, SettingsPart } from "#source/contract/shared.ts";
import { BidStatus, PaymentMethod } from "#source/domain/bid.ts";
import { BoardColumn, MoveReason } from "#source/domain/board.ts";
import { CostGroup, CostLineKind, CostTiming } from "#source/domain/cost-line.ts";
import { DebtKind, DebtPayer, DebtPeriod, DebtStatus } from "#source/domain/debt.ts";
import { DecisionOutcome, DecisionRule, DecisionSubject } from "#source/domain/decision.ts";
import { ChecklistItem, ChecklistStatus, SaleType } from "#source/domain/diligence.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import {
  BindingLimit,
  GroupProblem,
  MemberRole,
  PurchaseStructure,
  ShareMode,
} from "#source/domain/group.ts";
import { LotField, PropertyKind } from "#source/domain/lot.ts";
import { allReviewSubjects, Profession } from "#source/domain/review.ts";
import { Acceptance, Occupancy, SaleTermsPart } from "#source/domain/sale-terms.ts";
import { ScenarioInput } from "#source/domain/scenario.ts";
import { TaskEffect, TaskKind } from "#source/domain/tasks.ts";
import { apiClient, jsonOf } from "#tests/support/api-client.ts";
import { referenceDeal } from "#tests/support/deal-setup.ts";
import { sampleLot } from "#tests/support/ports.ts";

const AMOUNT_IN_CENTS = 2_286_911;
const LARGE_AMOUNT_IN_CENTS = 123_456_789;
const NEGATIVE_AMOUNT_IN_CENTS = -105;
const RATE_IN_BASIS_POINTS = 2040;
const AREA_IN_SQUARE_DECIMETERS = 4425;
const ENTRY_COUNT = 3;
const HOUR_COUNT = 48;
const MONTH_COUNT = 6;
const STAGE_NUMBER = 2;
const CHECKED_COUNT = 3;
const YEAR_NUMBER = 2025;

function members<T extends string>(values: Readonly<Record<string, T>>): readonly (readonly T[])[] {
  return Object.values(values).map((value) => [value]);
}

function firstOf<T extends string>(values: Readonly<Record<string, T>>): T {
  const [first] = Object.values(values);
  if (first == null) {
    throw new RangeError("the list has no value");
  }
  return first;
}

function call(module: ModuleExports, name: string, argumentList: readonly unknown[]): unknown {
  const target = module[name];
  if (typeof target !== "function") {
    return `${name} is missing`;
  }
  const result: unknown = Reflect.apply(target, null, argumentList);
  return result;
}

function differences(
  pages: ModuleExports,
  client: ModuleExports,
  cases: Readonly<Record<string, readonly (readonly unknown[])[]>>,
): readonly string[] {
  const found: string[] = [];
  const functionNames = Object.keys(pages).filter((name) => typeof pages[name] === "function");
  for (const name of functionNames) {
    const argumentLists = cases[name];
    if (argumentLists == null) {
      found.push(`${name} has no sample`);
      continue;
    }
    for (const argumentList of argumentLists) {
      const expected = call(pages, name, argumentList);
      const actual = call(client, name, argumentList);
      if (JSON.stringify(expected) !== JSON.stringify(actual)) {
        found.push(`${name}(${JSON.stringify(argumentList)}) gives ${JSON.stringify(actual)}`);
      }
    }
  }
  return found;
}

function tasksFor(kind: TaskKind): readonly (readonly unknown[])[] {
  const subjects = [
    firstOf(GroupProblem),
    firstOf(Profession),
    firstOf(ChecklistItem),
    firstOf(LotField),
    "free text",
  ];
  return subjects.map((subject) => [
    { isCritical: false, kind, subject, suggestedPersonId: "person" },
  ]);
}

test("keeps every text and label of the pages in the copy of the app", async () => {
  const pages: ModuleExports = await import("#source/adapters/http/copy.ts");
  const client: ModuleExports = await import("#source/client/copy.ts");
  const cases = {
    acceptanceLabel: members(Acceptance),
    activityLabel: members(ActivityKind),
    bidStatusLabel: members(BidStatus),
    bindingLabel: members(BindingLimit),
    boardColumnLabel: members(BoardColumn),
    boardRuleLabel: members(BoardColumn),
    checklistLabel: members(ChecklistItem),
    checklistStatusLabel: members(ChecklistStatus),
    costGroupLabel: members(CostGroup),
    costKindLabel: members(CostLineKind),
    dealChangeLabel: members(DealChange),
    debtKindLabel: members(DebtKind),
    debtPayerLabel: members(DebtPayer),
    debtPeriodLabel: members(DebtPeriod),
    debtStatusLabel: members(DebtStatus),
    decisionRuleLabel: members(DecisionRule),
    decisionSubjectLabel: members(DecisionSubject),
    entryCountText: [[ENTRY_COUNT]],
    evidenceLabel: members(EvidenceClass),
    filteredCountText: [
      [1, ENTRY_COUNT],
      [ENTRY_COUNT, ENTRY_COUNT],
    ],
    groupProblemLabel: members(GroupProblem),
    hoursText: [[null], [HOUR_COUNT]],
    linkKindLabel: members(LinkKind),
    lotFieldLabel: members(LotField),
    missingInputLabel: Object.values(ScenarioInput).map((input) => [{ input, label: "Reforma" }]),
    moveReasonLabel: members(MoveReason),
    occupancyLabel: members(Occupancy),
    outcomeLabel: members(DecisionOutcome),
    pageText: [[1, STAGE_NUMBER]],
    paymentMethodLabel: members(PaymentMethod),
    problemText: [["name"], ["mystery"]],
    professionLabel: members(Profession),
    propertyKindLabel: members(PropertyKind),
    purchaseStructureLabel: members(PurchaseStructure),
    reviewSubjectLabel: allReviewSubjects().map((subject) => [subject]),
    roleLabel: members(MemberRole),
    rowProblemLabel: members(RowProblem),
    saleInMonthsText: [["R$ 1,00", MONTH_COUNT]],
    saleTermsPartLabel: members(SaleTermsPart),
    saleTypeLabel: members(SaleType),
    settingsPartLabel: members(SettingsPart),
    shareModeLabel: members(ShareMode),
    stageLabel: [[1], [STAGE_NUMBER]],
    taskEffectLabel: members(TaskEffect),
    taskEvidenceText: members(TaskKind),
    taskLabel: members(TaskKind),
    taskReasonText: members(TaskKind),
    taskText: Object.values(TaskKind).flatMap((kind) => tasksFor(kind)),
    timingLabel: members(CostTiming),
  };
  expect(differences(pages, client, cases)).toEqual([]);
  expect(client["copy"]).toMatchObject(pages["copy"] ?? {});
  expect(client["problemTexts"]).toMatchObject(pages["problemTexts"] ?? {});
  expect(client["caixaHeadings"]).toEqual(caixaHeadings);
});

test("formats and reads amounts, rates, areas, and dates the way the pages do", async () => {
  const pages: ModuleExports = await import("#source/adapters/http/format.ts");
  const client: ModuleExports = await import("#source/client/format.ts");
  const amounts = [
    [null],
    [0],
    [NEGATIVE_AMOUNT_IN_CENTS],
    [AMOUNT_IN_CENTS],
    [LARGE_AMOUNT_IN_CENTS],
  ];
  const texts = [
    ["1.234,56"],
    ["1234.5"],
    ["-10"],
    ["abc"],
    [" 12 "],
    ["1.234"],
    [""],
    ["1234567"],
  ];
  const cases = {
    basisPointsToField: [[null], [RATE_IN_BASIS_POINTS]],
    centsToField: amounts,
    centsToInput: amounts,
    formatArea: [[null], [AREA_IN_SQUARE_DECIMETERS]],
    formatCalendarDate: [["2026-12-09"]],
    formatDateTime: [["2026-12-09T12:30:00.000Z"]],
    formatMoney: amounts,
    formatPercent: [[null], [0], [RATE_IN_BASIS_POINTS], [NEGATIVE_AMOUNT_IN_CENTS]],
    parseBasisPoints: texts,
    parseCents: texts,
    parseWholeNumber: texts,
  };
  expect(differences(pages, client, cases)).toEqual([]);
});

test("describes the lots the way the pages do", async () => {
  const pages: ModuleExports = await import("#source/adapters/http/views/lot-summary.ts");
  const client: ModuleExports = await import("#source/client/lot-summary.ts");
  const lots = [
    [sampleLot()],
    [
      sampleLot({
        appraisalValueInCents: null,
        city: null,
        discountInBasisPoints: null,
        district: "",
        priceInCents: null,
        privateAreaInSquareDecimeters: null,
        saleType: null,
      }),
    ],
  ];
  const cases = { lotFactsText: lots, lotPricesText: lots };
  expect(differences(pages, client, cases)).toEqual([]);
  expect(call(client, "lotTitle", [sampleLot()])).toBe("Apartamento · Rua Exemplo, 100, Apto 201");
});

test("describes every kind of activity the way the pages do", () => {
  const richDetail = {
    amountInCents: AMOUNT_IN_CENTS,
    change: firstOf(DealChange),
    changed: 1,
    checked: CHECKED_COUNT,
    created: STAGE_NUMBER,
    criticalTasks: 1,
    delisted: 1,
    documents: `${firstOf(LinkKind)} unknown`,
    evidence: EvidenceClass.CONFIRMED,
    exitRule: "Vende a cota ao grupo",
    fields: `${firstOf(LotField)} unknown`,
    item: firstOf(ChecklistItem),
    kind: firstOf(DebtKind),
    label: "Reforma",
    maximumContributionInCents: AMOUNT_IN_CENTS,
    monthsToSale: MONTH_COUNT,
    moved: 1,
    origin: "lista.csv",
    part: firstOf(SettingsPart),
    parts: firstOf(SaleTermsPart),
    payer: firstOf(DebtPayer),
    person: "Ana",
    plannedBidInCents: AMOUNT_IN_CENTS,
    profession: firstOf(Profession),
    professionalName: "Dra. Lima",
    purchaseStructure: firstOf(PurchaseStructure),
    reason: firstOf(MoveReason),
    rejected: 1,
    reviewedOn: "2026-12-01",
    role: firstOf(MemberRole),
    rule: firstOf(DecisionRule),
    salePriceEvidence: EvidenceClass.HYPOTHESIS,
    salePriceInCents: AMOUNT_IN_CENTS,
    salePriceSource: "Portal",
    shareMode: firstOf(ShareMode),
    skipped: 0,
    source: "https://example.test",
    states: "SE",
    status: firstOf(ChecklistStatus),
    subject: firstOf(DecisionSubject),
    to: firstOf(BoardColumn),
    totalInCents: AMOUNT_IN_CENTS,
    unchanged: CHECKED_COUNT,
    year: YEAR_NUMBER,
  };
  const sparseDetail = {
    rateInBasisPoints: RATE_IN_BASIS_POINTS,
    reason: "Mudou de ideia",
    reviewedOn: "2026-11-30",
  };
  const found: string[] = [];
  for (const kind of Object.values(ActivityKind)) {
    for (const detail of [richDetail, sparseDetail]) {
      const activity: Activity = {
        createdAt: "2026-12-09T12:00:00.000Z",
        createdBy: null,
        detail,
        groupId: "group",
        isAutomatic: false,
        kind,
        opportunityId: null,
      };
      if (activityDetail(activity) !== pageActivityDetail(activity)) {
        found.push(`${kind} gives ${activityDetail(activity)}`);
      }
    }
  }
  expect(found).toEqual([]);
});

test("draws the ruler of a lot with the geometry of the pages", async () => {
  const { opportunity, ports } = await referenceDeal();
  const client = apiClient(ports, "first@example.test");
  const view = await jsonOf<GroupLotsView>(client.get(`/api/groups/${opportunity.groupId}`));
  const analyses = view.list.page.items.map((item) => item.analysis);
  expect(analyses.map((analysis) => rulerGeometry(analysis))).toEqual(
    analyses.map((analysis) => pageRulerGeometry(analysis)),
  );
  expect(analyses.map((analysis) => rulerGeometry(analysis))).not.toContain(null);
});

type ModuleExports = Readonly<Record<string, unknown>>;
