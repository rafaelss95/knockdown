CREATE TABLE invitations (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES purchase_groups (id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  invited_by TEXT NOT NULL REFERENCES people (id),
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  answered_at TEXT
);

CREATE INDEX invitations_by_email ON invitations (email, status);

CREATE INDEX invitations_by_group ON invitations (group_id, status);
