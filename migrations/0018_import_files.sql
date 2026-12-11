CREATE TABLE import_files (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES purchase_groups (id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id)
);

CREATE INDEX import_files_by_group ON import_files (group_id, created_at);

CREATE INDEX import_files_by_age ON import_files (created_at);
