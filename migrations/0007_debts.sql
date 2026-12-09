CREATE TABLE debts (
  id TEXT PRIMARY KEY,
  opportunity_id TEXT NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  description TEXT NOT NULL,
  debt_year INTEGER,
  principal_cents INTEGER NOT NULL,
  fine_cents INTEGER NOT NULL,
  interest_cents INTEGER NOT NULL,
  reference_date TEXT NOT NULL,
  status TEXT NOT NULL,
  payer TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id)
);

CREATE INDEX debts_by_opportunity ON debts (opportunity_id, created_at);
