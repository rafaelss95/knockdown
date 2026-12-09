import { expect, test } from "vitest";
import { recordDebt, removeDebt } from "#source/application/debts.ts";
import { answerChecklistItem } from "#source/application/diligence.ts";
import { showLot } from "#source/application/scenario-editing.ts";
import { ValidationError } from "#source/application/validation-error.ts";
import { DebtKind, DebtPayer, DebtProblem, DebtStatus } from "#source/domain/debt.ts";
import { ChecklistItem, ChecklistStatus } from "#source/domain/diligence.ts";
import { DealAssumption } from "#source/domain/review.ts";
import { TaskKind } from "#source/domain/tasks.ts";
import { referenceDeal } from "#tests/support/deal-setup.ts";

const PRINCIPAL_IN_CENTS = 100_000;
const FINE_IN_CENTS = 20_000;
const INTEREST_IN_CENTS = 6000;
const TAX_YEAR = 2025;

test("turns the debts the buyer pays into one cost line and asks a lawyer who pays", async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  const before = await showLot(ports, first, opportunity.id, null);
  expect(before.analysis.tasks.map((task) => task.kind)).toContain(TaskKind.CHECK_PROPERTY_TAX);
  const stored = await recordDebt(ports, first, opportunity.id, {
    description: " Unpaid tax ",
    fineInCents: FINE_IN_CENTS,
    interestInCents: INTEREST_IN_CENTS,
    kind: DebtKind.MUNICIPAL_PROPERTY_TAX,
    payer: DebtPayer.BUYER,
    principalInCents: PRINCIPAL_IN_CENTS,
    referenceDate: "2026-12-08",
    source: "City hall portal",
    status: DebtStatus.ACTIVE_DEBT,
    year: TAX_YEAR,
  });
  expect(stored.debt.description).toBe("Unpaid tax");
  const after = await showLot(ports, first, opportunity.id, null);
  expect(after.analysis.debtLine).toMatchObject({ amountInCents: 126_000 });
  expect(after.analysis.evaluation.result).toMatchObject({ profitInCents: 2_160_911 });
  expect(after.analysis.tasks.map((task) => task.kind)).not.toContain(TaskKind.CHECK_PROPERTY_TAX);
  expect(after.analysis.uncoveredReviews).toContain(DealAssumption.DEBT_PAYER);
  await removeDebt(ports, first, opportunity.id, stored.id);
  const removed = await showLot(ports, first, opportunity.id, null);
  expect(removed.analysis.debtLine).toBeNull();
  expect(removed.analysis.evaluation.result).toMatchObject({ profitInCents: 2_286_911 });
  await expect(
    recordDebt(ports, first, opportunity.id, { ...stored.debt, source: "" }),
  ).rejects.toThrow(new ValidationError([DebtProblem.SOURCE]));
});

test("closes the property tax task when the checklist says the tax was checked", async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  await answerChecklistItem(ports, first, opportunity.id, {
    item: ChecklistItem.MUNICIPAL_PROPERTY_TAX,
    note: "No debt on the portal",
    source: "City hall portal",
    status: ChecklistStatus.CLEAR,
  });
  const view = await showLot(ports, first, opportunity.id, null);
  expect(view.analysis.tasks.map((task) => task.kind)).not.toContain(TaskKind.CHECK_PROPERTY_TAX);
});
