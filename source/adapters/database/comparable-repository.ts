import type { Database, Row } from '#source/adapters/database/database';
import type { ComparableRepository, StoredComparable } from '#source/application/ports';
import { enumMember, integerColumn, textColumn } from '#source/adapters/database/rows';
import { ComparableReach } from '#source/domain/comparable';

export function comparableRepository(database: Database): ComparableRepository {
  return {
    add: async (opportunityId, stored) => {
      const { comparable } = stored;
      await database
        .prepare(
          'INSERT INTO comparables (id, opportunity_id, link, price_cents, area_square_decimeters, observed_on, reach, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          stored.id,
          opportunityId,
          comparable.link,
          comparable.priceInCents,
          comparable.areaInSquareDecimeters,
          comparable.observedOn,
          comparable.reach,
          stored.createdAt,
          stored.createdBy,
          stored.createdAt,
          stored.createdBy,
        )
        .run();
    },
    forOpportunity: async (opportunityId) => {
      const { results } = await database
        .prepare(
          'SELECT * FROM comparables WHERE opportunity_id = ? AND is_deleted = 0 ORDER BY created_at, id',
        )
        .bind(opportunityId)
        .all();
      return results.map((row) => comparableFrom(row));
    },
    remove: async (opportunityId, comparableId, stamp) => {
      await database
        .prepare(
          'UPDATE comparables SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE opportunity_id = ? AND id = ?',
        )
        .bind(stamp.at, stamp.by, opportunityId, comparableId)
        .run();
    },
  };
}

function comparableFrom(row: Row): StoredComparable {
  return {
    comparable: {
      areaInSquareDecimeters: integerColumn(row, 'area_square_decimeters'),
      link: textColumn(row, 'link'),
      observedOn: textColumn(row, 'observed_on'),
      priceInCents: integerColumn(row, 'price_cents'),
      reach: enumMember(Object.values(ComparableReach), textColumn(row, 'reach')),
    },
    createdAt: textColumn(row, 'created_at'),
    createdBy: textColumn(row, 'created_by'),
    id: textColumn(row, 'id'),
  };
}
