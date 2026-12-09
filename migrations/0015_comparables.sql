CREATE TABLE comparables (
  id TEXT PRIMARY KEY,
  opportunity_id TEXT NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  link TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  area_square_decimeters INTEGER NOT NULL,
  observed_on TEXT NOT NULL,
  reach TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id)
);

CREATE INDEX comparables_by_opportunity ON comparables (opportunity_id, created_at);
