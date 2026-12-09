import type { Database, Row } from "#source/adapters/database/database.ts";
import type { Bid, BidRepository } from "#source/application/ports.ts";
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  groupedByOpportunity,
  integerColumn,
  nullableIntegerColumn,
  textColumn,
} from "#source/adapters/database/rows.ts";
import { BidStatus } from "#source/domain/bid.ts";

export function bidRepository(database: Database): BidRepository {
  return {
    add: async (bid) => {
      await database
        .prepare(
          "INSERT INTO bids (id, opportunity_id, amount_cents, status, ceiling_cents, profit_cents, created_at, created_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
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
        .prepare("SELECT * FROM bids WHERE opportunity_id = ? ORDER BY created_at, id")
        .bind(opportunityId)
        .all();
      return results.map((row) => bidFrom(row));
    },
    remove: async (bidId) => {
      await database.prepare("DELETE FROM bids WHERE id = ?").bind(bidId).run();
    },
    updateStatus: async (bidId, status, updatedAt) => {
      await database
        .prepare("UPDATE bids SET status = ?, updated_at = ? WHERE id = ?")
        .bind(status, updatedAt, bidId)
        .run();
    },
  };
}

function bidFrom(row: Row): Bid {
  return {
    amountInCents: integerColumn(row, "amount_cents"),
    ceilingInCents: nullableIntegerColumn(row, "ceiling_cents"),
    createdAt: textColumn(row, "created_at"),
    createdBy: textColumn(row, "created_by"),
    id: textColumn(row, "id"),
    opportunityId: textColumn(row, "opportunity_id"),
    profitInCents: nullableIntegerColumn(row, "profit_cents"),
    status: enumMember(Object.values(BidStatus), textColumn(row, "status")),
    updatedAt: textColumn(row, "updated_at"),
  };
}
