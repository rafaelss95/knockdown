CREATE TABLE sale_terms (
  opportunity_id TEXT PRIMARY KEY REFERENCES opportunities (id) ON DELETE CASCADE,
  auctioneer TEXT NOT NULL,
  stages TEXT NOT NULL,
  commission_rule TEXT NOT NULL,
  payment_rules TEXT NOT NULL,
  financing_acceptance TEXT NOT NULL,
  fgts_acceptance TEXT NOT NULL,
  occupancy TEXT NOT NULL,
  declared_debts TEXT NOT NULL,
  source TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL REFERENCES people (id)
);
