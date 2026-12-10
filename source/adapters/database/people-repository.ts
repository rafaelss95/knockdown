import type { Database, Row } from '#source/adapters/database/database.ts';
import type { PeopleRepository, Person } from '#source/application/ports.ts';
import { textColumn } from '#source/adapters/database/rows.ts';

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
    save: async (person, createdAt) => {
      await database
        .prepare(
          'INSERT INTO people (id, email, display_name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET display_name = excluded.display_name ON CONFLICT (email) DO NOTHING',
        )
        .bind(person.id, person.email, person.displayName, createdAt)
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
