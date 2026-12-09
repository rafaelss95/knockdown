import { expect, test } from "vitest";
import { AbsentResourceError } from "#source/application/absent-resource-error.ts";
import { importLots } from "#source/application/opportunities.ts";
import { signIn } from "#source/application/people.ts";
import {
  removeCostLine,
  saveCostLine,
  saveScenarioInputs,
  showLot,
} from "#source/application/scenario-editing.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { EvidenceClass } from "#source/domain/evidence.ts";
import { BindingLimit } from "#source/domain/group.ts";
import { TaskKind } from "#source/domain/tasks.ts";
import { referenceDeal } from "#tests/support/deal-setup.ts";
import { groupWithPeople, sampleLot, testPorts } from "#tests/support/ports.ts";
import {
  aggregateLine,
  costLine,
  REFERENCE_BID_IN_CENTS,
} from "#tests/support/reference-example.ts";

const FIXED_COST_IN_CENTS = 100_000;
const PLAN_BID_IN_CENTS = 5_642_589;

test("opens a new lot with the cost template and a task for every missing input", async () => {
  const ports = testPorts();
  const { group, people } = await groupWithPeople(ports, ["owner@example.test"]);
  const [owner] = people;
  if (owner == null) {
    return;
  }
  await importLots(ports, owner, group.id, [sampleLot()], "list.csv");
  const [opportunity] = await ports.opportunities.forGroup(group.id);
  const view = await showLot(ports, owner, opportunity?.id ?? "", null);
  expect(view.analysis.evaluation.result).toBeNull();
  expect(view.analysis.scenario.costLines.map((line) => line.label)).toEqual([
    "Auctioneer commission",
    "Property transfer tax",
    "Deed and registry",
    "Renovation",
    "Condominium fee",
    "Municipal property tax",
    "Brokerage",
    "Income tax on the gain",
  ]);
  expect(view.analysis.tasks.map((task) => task.kind)).toEqual([
    TaskKind.ADD_NOTICE_LINK,
    TaskKind.ADD_PROPERTY_RECORD_LINK,
    TaskKind.FILL_SALE_PRICE,
    TaskKind.FILL_MONTHS_TO_SALE,
    ...Array.from(
      { length: view.analysis.scenario.costLines.length },
      () => TaskKind.FILL_COST_LINE,
    ),
    TaskKind.CHECK_PROPERTY_TAX,
    TaskKind.REQUEST_REVIEW,
  ]);
  expect(view.versions).toHaveLength(1);
  const again = await showLot(ports, owner, opportunity?.id ?? "", null);
  expect(again.analysis.scenario.costLines.map((line) => line.id)).toEqual(
    view.analysis.scenario.costLines.map((line) => line.id),
  );
});

test("reproduces the reference deal through the use cases", async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  const view = await showLot(ports, first, opportunity.id, null);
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
  expect(view.analysis.breakEven).toEqual({
    bidLimitInCents: 10_142_589,
    costRiseInBasisPoints: 6812,
    saleDropInBasisPoints: 1694,
  });
  const simulated = await showLot(ports, first, opportunity.id, REFERENCE_BID_IN_CENTS + 1);
  expect(simulated.analysis.bidInCents).toBe(REFERENCE_BID_IN_CENTS + 1);
});

test("edits and removes cost lines and refuses invalid input", async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  await saveCostLine(
    ports,
    first,
    opportunity.id,
    costLine({ amountInCents: FIXED_COST_IN_CENTS, label: "Paint" }),
    null,
  );
  const withPaint = await ports.scenarios.find(opportunity.id);
  const added = withPaint?.costLines.at(-1);
  await saveCostLine(
    ports,
    first,
    opportunity.id,
    costLine({ amountInCents: FIXED_COST_IN_CENTS, label: "Paint and floor" }),
    added?.id ?? null,
  );
  const edited = await ports.scenarios.find(opportunity.id);
  expect(edited?.costLines.at(-1)?.label).toBe("Paint and floor");
  await removeCostLine(ports, first, opportunity.id, added?.id ?? "");
  const removed = await ports.scenarios.find(opportunity.id);
  expect(removed?.costLines).toHaveLength(1);
  await expect(
    saveCostLine(
      ports,
      first,
      opportunity.id,
      costLine({
        amountInCents: -1,
        evidence: { evidenceClass: EvidenceClass.CONFIRMED, source: "" },
        label: " ",
      }),
      null,
    ),
  ).rejects.toThrow(ValidationError);
  await expect(
    saveScenarioInputs(ports, first, opportunity.id, {
      monthsToSale: Number.NaN,
      plannedBidInCents: -1,
      salePriceEvidence: { evidenceClass: EvidenceClass.CONFIRMED, source: "" },
      salePriceInCents: null,
      targetProfitInCents: Number.NaN,
    }),
  ).rejects.toThrow(ValidationError);
});

test("hides a lot from people outside its group", async () => {
  const { opportunity, ports } = await referenceDeal();
  const stranger = await signIn(ports, "stranger@example.test");
  await expect(showLot(ports, stranger, opportunity.id, null)).rejects.toThrow(AbsentResourceError);
});

test("refuses to mark the aggregate itself as an itemized part", async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  await expect(
    saveCostLine(ports, first, opportunity.id, { ...aggregateLine(), isItemized: true }, null),
  ).rejects.toThrow(new ValidationError(["itemized-kind"]));
});
