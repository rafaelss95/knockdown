CREATE TABLE sale_terms_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  opportunity_id TEXT NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  auctioneer TEXT NOT NULL,
  stages TEXT NOT NULL,
  commission_rule TEXT NOT NULL,
  payment_rules TEXT NOT NULL,
  financing_acceptance TEXT NOT NULL,
  fgts_acceptance TEXT NOT NULL,
  occupancy TEXT NOT NULL,
  declared_debts TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id)
);

CREATE INDEX sale_terms_versions_by_opportunity ON sale_terms_versions (opportunity_id, id);

INSERT INTO sale_terms_versions (opportunity_id, auctioneer, stages, commission_rule, payment_rules, financing_acceptance, fgts_acceptance, occupancy, declared_debts, source, created_at, created_by)
SELECT opportunity_id, auctioneer, stages, commission_rule, payment_rules, financing_acceptance, fgts_acceptance, occupancy, declared_debts, source, updated_at, updated_by FROM sale_terms;
