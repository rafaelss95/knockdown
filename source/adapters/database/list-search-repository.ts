import type { Database, Row } from '#source/adapters/database/database';
import type { ListSearchRepository, StoredListSearch } from '#source/application/ports';
import { textColumn } from '#source/adapters/database/rows';

export function listSearchRepository(database: Database): ListSearchRepository {
  return {
    forPerson: async (groupId, personId): Promise<ReadonlyArray<StoredListSearch>> => {
      const { results } = await database
        .prepare(
          'SELECT * FROM list_searches WHERE group_id = ? AND person_id = ? AND is_deleted = 0 ORDER BY updated_at, id',
        )
        .bind(groupId, personId)
        .all();
      return results.map((row) => listSearchFrom(row)).toReversed();
    },
    remove: async (groupId, personId, searchId, stamp): Promise<void> => {
      await database
        .prepare(
          'UPDATE list_searches SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE group_id = ? AND person_id = ? AND id = ?',
        )
        .bind(stamp.at, stamp.by, groupId, personId, searchId)
        .run();
    },
    save: async (groupId, personId, stored, stamp): Promise<void> => {
      await database
        .prepare(
          'INSERT INTO list_searches (id, group_id, person_id, name, query, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (group_id, person_id, name) DO UPDATE SET query = excluded.query, is_deleted = 0, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
        )
        .bind(
          stored.id,
          groupId,
          personId,
          stored.search.name,
          stored.search.query,
          stamp.at,
          stamp.by,
          stamp.at,
          stamp.by,
        )
        .run();
    },
  };
}

function listSearchFrom(row: Row): StoredListSearch {
  return {
    id: textColumn(row, 'id'),
    search: { name: textColumn(row, 'name'), query: textColumn(row, 'query') },
  };
}
