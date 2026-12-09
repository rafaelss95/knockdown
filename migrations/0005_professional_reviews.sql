CREATE TABLE professional_reviews (
  id TEXT PRIMARY KEY,
  opportunity_id TEXT NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  profession TEXT NOT NULL,
  professional_name TEXT NOT NULL,
  registration_number TEXT NOT NULL,
  reviewed_on TEXT NOT NULL,
  scope TEXT NOT NULL,
  subjects TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id)
);

CREATE INDEX professional_reviews_by_opportunity ON professional_reviews (opportunity_id, created_at);
