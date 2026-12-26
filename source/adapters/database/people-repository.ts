import type { Database, Row } from '#source/adapters/database/database';
import type { PeopleRepository } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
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
    find: findPerson(database),
    findByEmail: findByEmail(database),
    forget: forgetPerson(database),
    markNotification: markNotification(database),
    markNotificationsRead: markNotificationsRead(database),
    named: peopleNamed(database),
    notificationStates: notificationStates(database),
    notificationsReadAt: notificationsReadAt(database),
    save: savePerson(database),
  };
}

function findPerson(database: Database): PeopleRepository['find'] {
  return async (personId): Promise<Person | null> => {
    const row = await database.prepare('SELECT * FROM people WHERE id = ?').bind(personId).first();
    return row == null ? null : personFrom(row);
  };
}

function findByEmail(database: Database): PeopleRepository['findByEmail'] {
  return async (email): Promise<Person | null> => {
    const row = await database.prepare('SELECT * FROM people WHERE email = ?').bind(email).first();
    return row == null ? null : personFrom(row);
  };
}

function forgetPerson(database: Database): PeopleRepository['forget'] {
  return async (removal, stamp): Promise<void> => {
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
  };
}

function markNotification(database: Database): PeopleRepository['markNotification'] {
  return async (personId, activityNumber, isRead, stamp): Promise<void> => {
    await database
      .prepare(
        'INSERT INTO notification_states (person_id, activity_id, is_read, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (person_id, activity_id) DO UPDATE SET is_read = excluded.is_read, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
      )
      .bind(personId, activityNumber, isRead ? 1 : 0, stamp.at, stamp.by, stamp.at, stamp.by)
      .run();
  };
}

function markNotificationsRead(database: Database): PeopleRepository['markNotificationsRead'] {
  return async (personId, stamp): Promise<void> => {
    await database.batch([
      database
        .prepare(
          'UPDATE people SET notifications_read_at = ?, updated_at = ?, updated_by = ? WHERE id = ?',
        )
        .bind(stamp.at, stamp.at, stamp.by, personId),
      database.prepare('DELETE FROM notification_states WHERE person_id = ?').bind(personId),
    ]);
  };
}

function peopleNamed(database: Database): PeopleRepository['named'] {
  return async (personIds): Promise<ReadonlyArray<Person>> => {
    const { results } = await database
      .prepare('SELECT * FROM people WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id')
      .bind(JSON.stringify(personIds))
      .all();
    return results.map((row) => personFrom(row));
  };
}

function notificationStates(database: Database): PeopleRepository['notificationStates'] {
  return async (personId): Promise<ReadonlyMap<number, boolean>> => {
    const { results } = await database
      .prepare('SELECT activity_id, is_read FROM notification_states WHERE person_id = ?')
      .bind(personId)
      .all();
    return new Map(
      results.map((row) => [integerColumn(row, 'activity_id'), booleanColumn(row, 'is_read')]),
    );
  };
}

function notificationsReadAt(database: Database): PeopleRepository['notificationsReadAt'] {
  return async (personId): Promise<string | null> => {
    const row = await database
      .prepare('SELECT notifications_read_at FROM people WHERE id = ?')
      .bind(personId)
      .first();
    return row == null ? null : nullableTextColumn(row, 'notifications_read_at');
  };
}

function savePerson(database: Database): PeopleRepository['save'] {
  return async (person, stamp): Promise<void> => {
    await database
      .prepare(
        'INSERT INTO people (id, email, display_name, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET display_name = excluded.display_name, updated_at = excluded.updated_at, updated_by = excluded.updated_by ON CONFLICT (email) DO NOTHING',
      )
      .bind(person.id, person.email, person.displayName, stamp.at, stamp.by, stamp.at, stamp.by)
      .run();
  };
}

export function personFrom(row: Row): Person {
  return {
    displayName: textColumn(row, 'display_name'),
    email: textColumn(row, 'email'),
    id: textColumn(row, 'id'),
  };
}
