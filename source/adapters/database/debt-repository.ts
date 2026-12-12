import type { Database, Row } from '#source/adapters/database/database';
import type { DebtRepository, StoredDebt } from '#source/application/ports';
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  integerColumn,
  nullableIntegerColumn,
  textColumn,
} from '#source/adapters/database/rows';
import { DebtKind, DebtPayer, DebtPaymentStatus } from '#source/domain/debt';

export function debtRepository(database: Database): DebtRepository {
  return {
    add: async (opportunityId, stored) => {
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
          stored.createdAt,
          stored.createdBy,
          stored.createdAt,
          stored.createdBy,
        )
        .run();
    },
    forGroup: async (groupId) => {
      const { results } = await database
        .prepare(
          `SELECT * FROM debts WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) AND is_deleted = 0 ORDER BY created_at, id`,
        )
        .bind(groupId)
        .all();
      return groupedByOpportunity(results, (row) => debtFrom(row));
    },
    forOpportunity: async (opportunityId) => {
      const { results } = await database
        .prepare(
          'SELECT * FROM debts WHERE opportunity_id = ? AND is_deleted = 0 ORDER BY created_at, id',
        )
        .bind(opportunityId)
        .all();
      return results.map((row) => debtFrom(row));
    },
    remove: async (opportunityId, debtId, stamp) => {
      await database
        .prepare(
          'UPDATE debts SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE opportunity_id = ? AND id = ?',
        )
        .bind(stamp.at, stamp.by, opportunityId, debtId)
        .run();
    },
  };
}

function debtFrom(row: Row): StoredDebt {
  return {
    createdAt: textColumn(row, 'created_at'),
    createdBy: textColumn(row, 'created_by'),
    debt: {
      description: textColumn(row, 'description'),
      fineInCents: integerColumn(row, 'fine_cents'),
      interestInCents: integerColumn(row, 'interest_cents'),
      kind: enumMember(Object.values(DebtKind), textColumn(row, 'kind')),
      payer: enumMember(Object.values(DebtPayer), textColumn(row, 'payer')),
      paymentStatus: enumMember(
        Object.values(DebtPaymentStatus),
        textColumn(row, 'payment_status'),
      ),
      principalInCents: integerColumn(row, 'principal_cents'),
      referenceDate: textColumn(row, 'reference_date'),
      source: textColumn(row, 'source'),
      year: nullableIntegerColumn(row, 'debt_year'),
    },
    id: textColumn(row, 'id'),
  };
}
