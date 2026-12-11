ALTER TABLE opportunities ADD COLUMN archived_at TEXT;
ALTER TABLE opportunities ADD COLUMN archived_by TEXT REFERENCES people(id);
