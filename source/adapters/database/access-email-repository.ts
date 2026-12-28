import type { Database } from '#source/adapters/database/database';
import type {
  AccessEmail,
  AccessEmailRepository,
} from '#source/application/access-email-repository';
import { textColumn } from '#source/adapters/database/rows';

export function accessEmailRepository(database: Database): AccessEmailRepository {
  return {
    add: addEmail(database),
    all: allEmails(database),
    isListed: isListed(database),
    remove: removeEmail(database),
  };
}

function addEmail(database: Database): AccessEmailRepository['add'] {
  return async (email, stamp): Promise<void> => {
    await database
      .prepare(
        'INSERT INTO access_emails (email, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?) ON CONFLICT (email) DO UPDATE SET created_at = excluded.created_at, created_by = excluded.created_by, updated_at = excluded.updated_at, updated_by = excluded.updated_by, is_deleted = 0',
      )
      .bind(email, stamp.at, stamp.by, stamp.at, stamp.by)
      .run();
  };
}

function allEmails(database: Database): AccessEmailRepository['all'] {
  return async (): Promise<ReadonlyArray<AccessEmail>> => {
    const { results } = await database
      .prepare(
        'SELECT access_emails.email, access_emails.created_at, people.display_name FROM access_emails JOIN people ON people.id = access_emails.created_by WHERE access_emails.is_deleted = 0 ORDER BY access_emails.email',
      )
      .all();
    return results.map((row) => ({
      addedAt: textColumn(row, 'created_at'),
      addedByName: textColumn(row, 'display_name'),
      email: textColumn(row, 'email'),
    }));
  };
}

function isListed(database: Database): AccessEmailRepository['isListed'] {
  return async (email): Promise<boolean> => {
    const row = await database
      .prepare('SELECT email FROM access_emails WHERE email = ? AND is_deleted = 0')
      .bind(email)
      .first();
    return row != null;
  };
}

function removeEmail(database: Database): AccessEmailRepository['remove'] {
  return async (email, stamp): Promise<void> => {
    await database
      .prepare(
        'UPDATE access_emails SET is_deleted = 1, updated_at = ?, updated_by = ? WHERE email = ?',
      )
      .bind(stamp.at, stamp.by, email)
      .run();
  };
}
