import type { Database, Row } from '#source/adapters/database/database';
import type { PeopleRepository, Person } from '#source/application/ports';
import { activityStatement } from '#source/adapters/database/activity-repository';
import {
  booleanColumn,
  nullableTextColumn,
  integerColumn,
  textColumn,
} from '#source/adapters/database/rows';

const FORGOTTEN_EMAIL_PREFIX = 'deleted:';

export function peopleRepository(database: Database): PeopleRepository {
  return {
    find: async (personId) => {
      const row = await database
        .prepare('SELECT * FROM people WHERE id = ?')
        .bind(personId)
        .first();
      return row == null ? null : personFrom(row);
    },
    findByEmail: async (email) => {
      const row = await database
        .prepare('SELECT * FROM people WHERE email = ?')
        .bind(email)
        .first();
      return row == null ? null : personFrom(row);
    },
    forget: async (removal, stamp) => {
      await database.batch(
        [
          removal.removedGroupIds.map((groupId) =>
            database
              .prepare(
                'UPDATE purchase_groups SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE id = ?',
              )
              .bind(stamp.at, stamp.by, groupId),
          ),
          removal.activities.map((activity) => activityStatement(database, activity)),
          [
            database
              .prepare(
                'UPDATE people SET display_name = ?, email = ?, account_deleted_at = ?, updated_at = ?, updated_by = ? WHERE id = ?',
              )
              .bind(
                removal.keptName,
                `${FORGOTTEN_EMAIL_PREFIX}${removal.personId}`,
                stamp.at,
                stamp.at,
                stamp.by,
                removal.personId,
              ),
          ],
        ].flat(),
      );
    },
    markNotification: async (personId, activityNumber, isRead, stamp) => {
      await database
        .prepare(
          'INSERT INTO notification_states (person_id, activity_id, is_read, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (person_id, activity_id) DO UPDATE SET is_read = excluded.is_read, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
        )
        .bind(personId, activityNumber, isRead ? 1 : 0, stamp.at, stamp.by, stamp.at, stamp.by)
        .run();
    },
    markNotificationsRead: async (personId, stamp) => {
      await database.batch([
        database
          .prepare(
            'UPDATE people SET notifications_read_at = ?, updated_at = ?, updated_by = ? WHERE id = ?',
          )
          .bind(stamp.at, stamp.at, stamp.by, personId),
        database.prepare('DELETE FROM notification_states WHERE person_id = ?').bind(personId),
      ]);
    },
    named: async (personIds) => {
      const { results } = await database
        .prepare('SELECT * FROM people WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id')
        .bind(JSON.stringify(personIds))
        .all();
      return results.map((row) => personFrom(row));
    },
    notificationStates: async (personId) => {
      const { results } = await database
        .prepare('SELECT activity_id, is_read FROM notification_states WHERE person_id = ?')
        .bind(personId)
        .all();
      return new Map(
        results.map((row) => [integerColumn(row, 'activity_id'), booleanColumn(row, 'is_read')]),
      );
    },
    notificationsReadAt: async (personId) => {
      const row = await database
        .prepare('SELECT notifications_read_at FROM people WHERE id = ?')
        .bind(personId)
        .first();
      return row == null ? null : nullableTextColumn(row, 'notifications_read_at');
    },
    save: async (person, stamp) => {
      await database
        .prepare(
          'INSERT INTO people (id, email, display_name, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET display_name = excluded.display_name, updated_at = excluded.updated_at, updated_by = excluded.updated_by ON CONFLICT (email) DO NOTHING',
        )
        .bind(person.id, person.email, person.displayName, stamp.at, stamp.by, stamp.at, stamp.by)
        .run();
    },
  };
}

export function personFrom(row: Row): Person {
  return {
    displayName: textColumn(row, 'display_name'),
    email: textColumn(row, 'email'),
    id: textColumn(row, 'id'),
  };
}
