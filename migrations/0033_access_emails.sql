CREATE TABLE access_emails (
  email TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id),
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL REFERENCES people (id),
  is_deleted INTEGER NOT NULL DEFAULT 0
);

INSERT INTO access_emails (email, created_at, created_by, updated_at, updated_by)
SELECT email, created_at, id, created_at, id
FROM people
WHERE account_deleted_at IS NULL;

INSERT OR IGNORE INTO access_emails (email, created_at, created_by, updated_at, updated_by)
SELECT email, created_at, created_by, created_at, created_by
FROM invitations
WHERE response_status = 'pending'
ORDER BY created_at;
