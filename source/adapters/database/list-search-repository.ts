import type { Database, Row } from '#source/adapters/database/database.ts';
import type { ListSearchRepository, StoredListSearch } from '#source/application/ports.ts';
import { textColumn } from '#source/adapters/database/rows.ts';

export function listSearchRepository(database: Database): ListSearchRepository {
  return {
    forPerson: async (groupId, personId) => {
      const { results } = await database
        .prepare(
          'SELECT * FROM list_searches WHERE group_id = ? AND person_id = ? ORDER BY created_at, id',
        )
        .bind(groupId, personId)
        .all();
      return results.map((row) => listSearchFrom(row)).toReversed();
    },
    remove: async (groupId, personId, searchId) => {
      await database
        .prepare('DELETE FROM list_searches WHERE group_id = ? AND person_id = ? AND id = ?')
        .bind(groupId, personId, searchId)
        .run();
    },
    save: async (stored) => {
      await database
        .prepare(
          'INSERT INTO list_searches (id, group_id, person_id, name, query, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (group_id, person_id, name) DO UPDATE SET query = excluded.query, created_at = excluded.created_at',
        )
        .bind(
          stored.id,
          stored.groupId,
          stored.personId,
          stored.search.name,
          stored.search.query,
          stored.createdAt,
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
