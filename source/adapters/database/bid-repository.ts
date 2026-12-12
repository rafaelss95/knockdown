import type { Database, Row } from '#source/adapters/database/database';
import type { Bid, BidRepository } from '#source/application/ports';
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  integerColumn,
  nullableEnumColumn,
  nullableIntegerColumn,
  textColumn,
} from '#source/adapters/database/rows';
import { BidProgressStatus, PaymentMethod } from '#source/domain/bid';

export function bidRepository(database: Database): BidRepository {
  return {
    add: async (bid) => {
      await database
        .prepare(
          'INSERT INTO bids (id, opportunity_id, amount_cents, progress_status, ceiling_cents, profit_cents, created_at, created_by, updated_at, updated_by, stage_number, deposit_cents, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          bid.id,
          bid.opportunityId,
          bid.amountInCents,
          bid.progressStatus,
          bid.ceilingInCents,
          bid.profitInCents,
          bid.createdAt,
          bid.createdBy,
          bid.updatedAt,
          bid.createdBy,
          bid.stageNumber,
          bid.depositInCents,
          bid.paymentMethod,
        )
        .run();
    },
    forGroup: async (groupId) => {
      const { results } = await database
        .prepare(
          `SELECT * FROM bids WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) AND is_deleted = 0 ORDER BY created_at, id`,
        )
        .bind(groupId)
        .all();
      return groupedByOpportunity(results, (row) => bidFrom(row));
    },
    forOpportunity: async (opportunityId) => {
      const { results } = await database
        .prepare(
          'SELECT * FROM bids WHERE opportunity_id = ? AND is_deleted = 0 ORDER BY created_at, id',
        )
        .bind(opportunityId)
        .all();
      return results.map((row) => bidFrom(row));
    },
    remove: async (bidId, stamp) => {
      await database
        .prepare('UPDATE bids SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE id = ?')
        .bind(stamp.at, stamp.by, bidId)
        .run();
    },
    update: async (bid, stamp) => {
      await database
        .prepare(
          'UPDATE bids SET amount_cents = ?, progress_status = ?, ceiling_cents = ?, profit_cents = ?, updated_at = ?, updated_by = ?, stage_number = ?, deposit_cents = ?, payment_method = ? WHERE id = ?',
        )
        .bind(
          bid.amountInCents,
          bid.progressStatus,
          bid.ceilingInCents,
          bid.profitInCents,
          stamp.at,
          stamp.by,
          bid.stageNumber,
          bid.depositInCents,
          bid.paymentMethod,
          bid.id,
        )
        .run();
    },
    updateProgressStatus: async (bidId, progressStatus, stamp) => {
      await database
        .prepare('UPDATE bids SET progress_status = ?, updated_at = ?, updated_by = ? WHERE id = ?')
        .bind(progressStatus, stamp.at, stamp.by, bidId)
        .run();
    },
  };
}

function bidFrom(row: Row): Bid {
  return {
    amountInCents: integerColumn(row, 'amount_cents'),
    ceilingInCents: nullableIntegerColumn(row, 'ceiling_cents'),
    createdAt: textColumn(row, 'created_at'),
    createdBy: textColumn(row, 'created_by'),
    depositInCents: nullableIntegerColumn(row, 'deposit_cents'),
    id: textColumn(row, 'id'),
    opportunityId: textColumn(row, 'opportunity_id'),
    paymentMethod: nullableEnumColumn(Object.values(PaymentMethod), row, 'payment_method'),
    profitInCents: nullableIntegerColumn(row, 'profit_cents'),
    progressStatus: enumMember(
      Object.values(BidProgressStatus),
      textColumn(row, 'progress_status'),
    ),
    stageNumber: nullableIntegerColumn(row, 'stage_number'),
    updatedAt: textColumn(row, 'updated_at'),
  };
}
