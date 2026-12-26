import type { Database, Row } from '#source/adapters/database/database';
import type { BidRepository } from '#source/application/ports';
import type { Bid } from '#source/application/stored-records';
import {
  enumColumn,
  GROUP_OPPORTUNITIES,
  groupedBy,
  integerColumn,
  nullableEnumColumn,
  nullableIntegerColumn,
  textColumn,
} from '#source/adapters/database/rows';
import { BidProgressStatus, PaymentMethod } from '#source/domain/bid';

export function bidRepository(database: Database): BidRepository {
  return {
    add: addBid(database),
    forGroup: bidsOfGroup(database),
    forOpportunity: bidsOfLot(database),
    remove: removeBid(database),
    update: updateBid(database),
    updateProgressStatus: updateProgressStatus(database),
  };
}

function addBid(database: Database): BidRepository['add'] {
  return async (opportunityId, bid): Promise<void> => {
    await database
      .prepare(
        'INSERT INTO bids (id, opportunity_id, amount_cents, progress_status, ceiling_cents, profit_cents, created_at, created_by, updated_at, updated_by, stage_number, deposit_cents, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(
        bid.id,
        opportunityId,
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
  };
}

function bidsOfGroup(database: Database): BidRepository['forGroup'] {
  return async (groupId): Promise<ReadonlyMap<string, ReadonlyArray<Bid>>> => {
    const { results } = await database
      .prepare(
        `SELECT * FROM bids WHERE opportunity_id IN (${GROUP_OPPORTUNITIES}) AND is_deleted = 0 ORDER BY created_at, id`,
      )
      .bind(groupId)
      .all();
    return groupedBy(results, 'opportunity_id', (row) => bidFrom(row));
  };
}

function bidsOfLot(database: Database): BidRepository['forOpportunity'] {
  return async (opportunityId): Promise<ReadonlyArray<Bid>> => {
    const { results } = await database
      .prepare(
        'SELECT * FROM bids WHERE opportunity_id = ? AND is_deleted = 0 ORDER BY created_at, id',
      )
      .bind(opportunityId)
      .all();
    return results.map((row) => bidFrom(row));
  };
}

function removeBid(database: Database): BidRepository['remove'] {
  return async (bidId, stamp): Promise<void> => {
    await database
      .prepare('UPDATE bids SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE id = ?')
      .bind(stamp.at, stamp.by, bidId)
      .run();
  };
}

function updateBid(database: Database): BidRepository['update'] {
  return async (bid, stamp): Promise<void> => {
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
  };
}

function updateProgressStatus(database: Database): BidRepository['updateProgressStatus'] {
  return async (bidId, progressStatus, stamp): Promise<void> => {
    await database
      .prepare('UPDATE bids SET progress_status = ?, updated_at = ?, updated_by = ? WHERE id = ?')
      .bind(progressStatus, stamp.at, stamp.by, bidId)
      .run();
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
    paymentMethod: nullableEnumColumn(Object.values(PaymentMethod), row, 'payment_method'),
    profitInCents: nullableIntegerColumn(row, 'profit_cents'),
    progressStatus: enumColumn(Object.values(BidProgressStatus), row, 'progress_status'),
    stageNumber: nullableIntegerColumn(row, 'stage_number'),
    updatedAt: textColumn(row, 'updated_at'),
  };
}
