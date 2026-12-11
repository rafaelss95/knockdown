import type { Database, Row } from '#source/adapters/database/database.ts';
import type { Bid, BidRepository } from '#source/application/ports.ts';
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  integerColumn,
  nullableEnumColumn,
  nullableIntegerColumn,
  textColumn,
} from '#source/adapters/database/rows.ts';
import { BidStatus, PaymentMethod } from '#source/domain/bid.ts';

export function bidRepository(database: Database): BidRepository {
  return {
    add: async (bid) => {
      await database
        .prepare(
          'INSERT INTO bids (id, opportunity_id, amount_cents, status, ceiling_cents, profit_cents, created_at, created_by, updated_at, stage_number, deposit_cents, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          bid.id,
          bid.opportunityId,
          bid.amountInCents,
          bid.status,
          bid.ceilingInCents,
          bid.profitInCents,
          bid.createdAt,
          bid.createdBy,
          bid.updatedAt,
          bid.stageNumber,
          bid.depositInCents,
          bid.paymentMethod,
        )
        .run();
    },
    forGroup: async (groupId) => {
      const { results } = await database
        .prepare(
          `SELECT * FROM bids WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) ORDER BY created_at, id`,
        )
        .bind(groupId)
        .all();
      return groupedByOpportunity(results, (row) => bidFrom(row));
    },
    forOpportunity: async (opportunityId) => {
      const { results } = await database
        .prepare('SELECT * FROM bids WHERE opportunity_id = ? ORDER BY created_at, id')
        .bind(opportunityId)
        .all();
      return results.map((row) => bidFrom(row));
    },
    remove: async (bidId) => {
      await database.prepare('DELETE FROM bids WHERE id = ?').bind(bidId).run();
    },
    update: async (bid) => {
      await database
        .prepare(
          'UPDATE bids SET amount_cents = ?, status = ?, ceiling_cents = ?, profit_cents = ?, updated_at = ?, stage_number = ?, deposit_cents = ?, payment_method = ? WHERE id = ?',
        )
        .bind(
          bid.amountInCents,
          bid.status,
          bid.ceilingInCents,
          bid.profitInCents,
          bid.updatedAt,
          bid.stageNumber,
          bid.depositInCents,
          bid.paymentMethod,
          bid.id,
        )
        .run();
    },
    updateStatus: async (bidId, status, updatedAt) => {
      await database
        .prepare('UPDATE bids SET status = ?, updated_at = ? WHERE id = ?')
        .bind(status, updatedAt, bidId)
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
    stageNumber: nullableIntegerColumn(row, 'stage_number'),
    status: enumMember(Object.values(BidStatus), textColumn(row, 'status')),
    updatedAt: textColumn(row, 'updated_at'),
  };
}
