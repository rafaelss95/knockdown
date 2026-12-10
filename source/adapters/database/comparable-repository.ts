import type { Database, Row } from '#source/adapters/database/database.ts';
import type { ComparableRepository, StoredComparable } from '#source/application/ports.ts';
import { enumMember, integerColumn, textColumn } from '#source/adapters/database/rows.ts';
import { ComparableReach } from '#source/domain/comparable.ts';

export function comparableRepository(database: Database): ComparableRepository {
  return {
    add: async (opportunityId, stored) => {
      const { comparable } = stored;
      await database
        .prepare(
          'INSERT INTO comparables (id, opportunity_id, link, price_cents, area_square_decimeters, observed_on, reach, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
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
        )
        .run();
    },
    forOpportunity: async (opportunityId) => {
      const { results } = await database
        .prepare('SELECT * FROM comparables WHERE opportunity_id = ? ORDER BY created_at, id')
        .bind(opportunityId)
        .all();
      return results.map((row) => comparableFrom(row));
    },
    remove: async (opportunityId, comparableId) => {
      await database
        .prepare('DELETE FROM comparables WHERE opportunity_id = ? AND id = ?')
        .bind(opportunityId, comparableId)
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
