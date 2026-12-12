import type { Database, Row } from '#source/adapters/database/database';
import type { ListSearchRepository, StoredListSearch } from '#source/application/ports';
import { textColumn } from '#source/adapters/database/rows';

export function listSearchRepository(database: Database): ListSearchRepository {
  return {
    forPerson: async (groupId, personId) => {
      const { results } = await database
        .prepare(
          'SELECT * FROM list_searches WHERE group_id = ? AND person_id = ? AND is_deleted = 0 ORDER BY updated_at, id',
        )
        .bind(groupId, personId)
        .all();
      return results.map((row) => listSearchFrom(row)).toReversed();
    },
    remove: async (groupId, personId, searchId, stamp) => {
      await database
        .prepare(
          'UPDATE list_searches SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE group_id = ? AND person_id = ? AND id = ?',
        )
        .bind(stamp.at, stamp.by, groupId, personId, searchId)
        .run();
    },
    save: async (stored) => {
      await database
        .prepare(
          'INSERT INTO list_searches (id, group_id, person_id, name, query, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (group_id, person_id, name) DO UPDATE SET query = excluded.query, is_deleted = 0, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
        )
        .bind(
          stored.id,
          stored.groupId,
          stored.personId,
          stored.search.name,
          stored.search.query,
          stored.createdAt,
          stored.personId,
          stored.createdAt,
          stored.personId,
        )
        .run();
    },
  };
}

function listSearchFrom(row: Row): StoredListSearch {
  return {
    createdAt: textColumn(row, 'created_at'),
    groupId: textColumn(row, 'group_id'),
    id: textColumn(row, 'id'),
    personId: textColumn(row, 'person_id'),
    search: { name: textColumn(row, 'name'), query: textColumn(row, 'query') },
  };
}
