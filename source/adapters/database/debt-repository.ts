import type { Database, Row } from '#source/adapters/database/database';
import type { DebtRepository } from '#source/application/ports';
import type { StoredDebt } from '#source/application/stored-records';
import {
  enumColumn,
  GROUP_OPPORTUNITIES,
  groupedBy,
  integerColumn,
  nullableIntegerColumn,
  textColumn,
} from '#source/adapters/database/rows';
import { DebtKind, DebtPayer, DebtPaymentStatus } from '#source/domain/debt';

export function debtRepository(database: Database): DebtRepository {
  return {
    add: addDebt(database),
    forGroup: debtsOfGroup(database),
    forOpportunity: debtsOfLot(database),
    remove: removeDebt(database),
  };
}

function addDebt(database: Database): DebtRepository['add'] {
  return async (opportunityId, stored, stamp): Promise<void> => {
    const { debt } = stored;
    await database
      .prepare(
        'INSERT INTO debts (id, opportunity_id, kind, description, debt_year, principal_cents, fine_cents, interest_cents, reference_date, payment_status, payer, source, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(
        stored.id,
        opportunityId,
        debt.kind,
        debt.description,
        debt.year,
        debt.principalInCents,
        debt.fineInCents,
        debt.interestInCents,
        debt.referenceDate,
        debt.paymentStatus,
        debt.payer,
        debt.source,
        stamp.at,
        stamp.by,
        stamp.at,
        stamp.by,
      )
      .run();
  };
}

function debtsOfGroup(database: Database): DebtRepository['forGroup'] {
  return async (groupId): Promise<ReadonlyMap<string, ReadonlyArray<StoredDebt>>> => {
    const { results } = await database
      .prepare(
        `SELECT * FROM debts WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) AND is_deleted = 0 ORDER BY created_at, id`,
      )
      .bind(groupId)
      .all();
    return groupedBy(results, 'opportunity_id', (row) => debtFrom(row));
  };
}

function debtsOfLot(database: Database): DebtRepository['forOpportunity'] {
  return async (opportunityId): Promise<ReadonlyArray<StoredDebt>> => {
    const { results } = await database
      .prepare(
        'SELECT * FROM debts WHERE opportunity_id = ? AND is_deleted = 0 ORDER BY created_at, id',
      )
      .bind(opportunityId)
      .all();
    return results.map((row) => debtFrom(row));
  };
}

function removeDebt(database: Database): DebtRepository['remove'] {
  return async (opportunityId, debtId, stamp): Promise<void> => {
    await database
      .prepare(
        'UPDATE debts SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE opportunity_id = ? AND id = ?',
      )
      .bind(stamp.at, stamp.by, opportunityId, debtId)
      .run();
  };
}

function debtFrom(row: Row): StoredDebt {
  return {
    debt: {
      description: textColumn(row, 'description'),
      fineInCents: integerColumn(row, 'fine_cents'),
      interestInCents: integerColumn(row, 'interest_cents'),
      kind: enumColumn(Object.values(DebtKind), row, 'kind'),
      payer: enumColumn(Object.values(DebtPayer), row, 'payer'),
      paymentStatus: enumColumn(Object.values(DebtPaymentStatus), row, 'payment_status'),
      principalInCents: integerColumn(row, 'principal_cents'),
      referenceDate: textColumn(row, 'reference_date'),
      source: textColumn(row, 'source'),
      year: nullableIntegerColumn(row, 'debt_year'),
    },
    id: textColumn(row, 'id'),
  };
}
