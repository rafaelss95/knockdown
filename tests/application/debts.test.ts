import { expect, test } from 'vitest';
import type { StoredDebt } from '#source/application/ports';
import { debtGroups, recordDebt, removeDebt } from '#source/application/debts';
import { answerChecklistItem } from '#source/application/diligence';
import { showLot } from '#source/application/scenario-editing';
import { ValidationError } from '#source/application/validation-error';
import {
  DebtKind,
  debtLikelihood,
  DebtPayer,
  DebtPeriod,
  DebtProblem,
  DebtPaymentStatus,
} from '#source/domain/debt';
import { ChecklistItem, ChecklistAnswerStatus } from '#source/domain/diligence';
import { DealAssumption } from '#source/domain/review';
import { TaskKind } from '#source/domain/tasks';
import { referenceDeal } from '#tests/support/deal-setup';

const PRINCIPAL_IN_CENTS = 100_000;
const FINE_IN_CENTS = 20_000;
const INTEREST_IN_CENTS = 6000;
const TAX_YEAR = 2025;

test('turns the debts the buyer pays into one cost line and asks a lawyer who pays', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  const before = await showLot(ports, first, opportunity.id, null);
  expect(before.analysis.tasks.map((task) => task.kind)).toContain(TaskKind.CHECK_PROPERTY_TAX);
  const stored = await recordDebt(ports, first, opportunity.id, {
    description: ' Unpaid tax ',
    fineInCents: FINE_IN_CENTS,
    interestInCents: INTEREST_IN_CENTS,
    kind: DebtKind.MUNICIPAL_PROPERTY_TAX,
    payer: DebtPayer.BUYER,
    paymentStatus: DebtPaymentStatus.ACTIVE_DEBT,
    principalInCents: PRINCIPAL_IN_CENTS,
    referenceDate: '2026-12-08',
    source: 'City hall portal',
    year: TAX_YEAR,
  });
  expect(stored.debt.description).toBe('Unpaid tax');
  const after = await showLot(ports, first, opportunity.id, null);
  expect(after.analysis.debtLine).toMatchObject({ amountInCents: 126_000 });
  expect(after.analysis.evaluation.result).toMatchObject({ profitInCents: 2_160_911 });
  expect(after.analysis.tasks.map((task) => task.kind)).not.toContain(TaskKind.CHECK_PROPERTY_TAX);
  expect(after.analysis.uncoveredReviews).toContain(DealAssumption.DEBT_PAYER);
  expect(after.debtGroups).toEqual([
    {
      debts: [
        {
          ...stored,
          likelihood: debtLikelihood(stored.debt, opportunity.lot.saleType),
          totalInCents: PRINCIPAL_IN_CENTS + FINE_IN_CENTS + INTEREST_IN_CENTS,
        },
      ],
      period: null,
    },
  ]);
  await removeDebt(ports, first, opportunity.id, stored.id);
  const removed = await showLot(ports, first, opportunity.id, null);
  expect(removed.analysis.debtLine).toBeNull();
  expect(removed.analysis.evaluation.result).toMatchObject({ profitInCents: 2_286_911 });
  await expect(
    recordDebt(ports, first, opportunity.id, { ...stored.debt, source: '' }),
  ).rejects.toThrow(new ValidationError([DebtProblem.SOURCE]));
});

test('closes the property tax task when the checklist says the tax was checked', async () => {
  const { opportunity, people, ports } = await referenceDeal();
  const [first] = people;
  if (first == null) {
    return;
  }
  await answerChecklistItem(ports, first, opportunity.id, {
    answerStatus: ChecklistAnswerStatus.CLEAR,
    item: ChecklistItem.MUNICIPAL_PROPERTY_TAX,
    note: 'No debt on the portal',
    source: 'City hall portal',
  });
  const view = await showLot(ports, first, opportunity.id, null);
  expect(view.analysis.tasks.map((task) => task.kind)).not.toContain(TaskKind.CHECK_PROPERTY_TAX);
});

test('groups the debts by the year the group bought the lot', () => {
  const debt = {
    description: 'Tax',
    fineInCents: 0,
    interestInCents: 0,
    kind: DebtKind.MUNICIPAL_PROPERTY_TAX,
    payer: DebtPayer.BUYER,
    paymentStatus: DebtPaymentStatus.ACTIVE_DEBT,
    principalInCents: PRINCIPAL_IN_CENTS,
    referenceDate: '2026-12-08',
    source: 'City hall portal',
    year: TAX_YEAR,
  };
  const stored = (identifier: string, year: number | null): StoredDebt => ({
    createdAt: '2026-12-08T12:00:00.000Z',
    createdBy: 'person',
    debt: { ...debt, year },
    id: identifier,
  });
  const groups = debtGroups(
    [stored('later', TAX_YEAR + 1), stored('earlier', TAX_YEAR - 1), stored('undated', null)],
    TAX_YEAR,
    null,
  );
  expect(groups.map((group) => [group.period, group.debts.map((entry) => entry.id)])).toEqual([
    [DebtPeriod.BEFORE_ACQUISITION, ['earlier']],
    [DebtPeriod.AFTER_ACQUISITION, ['later']],
    [DebtPeriod.WITHOUT_YEAR, ['undated']],
  ]);
});
