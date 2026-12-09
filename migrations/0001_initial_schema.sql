CREATE TABLE people (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE purchase_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  saved_search TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id)
);

CREATE TABLE memberships (
  group_id TEXT NOT NULL REFERENCES purchase_groups (id) ON DELETE CASCADE,
  person_id TEXT NOT NULL REFERENCES people (id),
  join_order INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (group_id, person_id)
);

CREATE TABLE opportunities (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES purchase_groups (id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  source_identifier TEXT NOT NULL,
  lot TEXT NOT NULL,
  board_column TEXT NOT NULL,
  share_mode TEXT NOT NULL,
  notice_link TEXT NOT NULL,
  property_record_link TEXT NOT NULL,
  is_in_latest_list INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id),
  updated_at TEXT NOT NULL,
  UNIQUE (group_id, source, source_identifier)
);

CREATE INDEX opportunities_by_group ON opportunities (group_id, board_column);

CREATE TABLE lot_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  opportunity_id TEXT NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  lot TEXT NOT NULL,
  changed_fields TEXT NOT NULL,
  origin TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id)
);

CREATE INDEX lot_versions_by_opportunity ON lot_versions (opportunity_id, id);

CREATE TABLE scenarios (
  opportunity_id TEXT PRIMARY KEY REFERENCES opportunities (id) ON DELETE CASCADE,
  sale_price_cents INTEGER,
  sale_price_evidence_class TEXT NOT NULL,
  sale_price_source TEXT NOT NULL,
  months_to_sale INTEGER,
  planned_bid_cents INTEGER,
  target_profit_cents INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL REFERENCES people (id)
);

CREATE TABLE cost_lines (
  id TEXT PRIMARY KEY,
  opportunity_id TEXT NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  cost_group TEXT NOT NULL,
  kind TEXT NOT NULL,
  label TEXT NOT NULL,
  amount_cents INTEGER,
  rate_basis_points INTEGER,
  timing TEXT NOT NULL,
  evidence_class TEXT NOT NULL,
  evidence_source TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id)
);

CREATE INDEX cost_lines_by_opportunity ON cost_lines (opportunity_id, position);

CREATE TABLE deal_members (
  opportunity_id TEXT NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  person_id TEXT NOT NULL REFERENCES people (id),
  role TEXT NOT NULL,
  maximum_contribution_cents INTEGER,
  typed_share_basis_points INTEGER,
  join_order INTEGER NOT NULL,
  PRIMARY KEY (opportunity_id, person_id)
);

CREATE TABLE votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  opportunity_id TEXT NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  person_id TEXT NOT NULL REFERENCES people (id),
  choice TEXT NOT NULL,
  rule TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX votes_by_opportunity ON votes (opportunity_id, subject, id);

CREATE TABLE bids (
  id TEXT PRIMARY KEY,
  opportunity_id TEXT NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL,
  ceiling_cents INTEGER,
  profit_cents INTEGER,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id),
  updated_at TEXT NOT NULL
);

CREATE INDEX bids_by_opportunity ON bids (opportunity_id, created_at);

CREATE TABLE activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id TEXT NOT NULL REFERENCES purchase_groups (id) ON DELETE CASCADE,
  opportunity_id TEXT REFERENCES opportunities (id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  detail TEXT NOT NULL,
  is_automatic INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT REFERENCES people (id)
);

CREATE INDEX activities_by_group ON activities (group_id, id);
