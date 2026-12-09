CREATE TABLE checklist_answers (
  opportunity_id TEXT NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  status TEXT NOT NULL,
  note TEXT NOT NULL,
  source TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL REFERENCES people (id),
  PRIMARY KEY (opportunity_id, item)
);
