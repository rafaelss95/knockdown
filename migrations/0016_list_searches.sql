CREATE TABLE list_searches (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES purchase_groups (id) ON DELETE CASCADE,
  person_id TEXT NOT NULL REFERENCES people (id),
  name TEXT NOT NULL,
  query TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (group_id, person_id, name)
);

CREATE INDEX list_searches_by_person ON list_searches (group_id, person_id, created_at);
