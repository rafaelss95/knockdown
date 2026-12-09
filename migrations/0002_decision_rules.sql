CREATE TABLE decision_rules (
  group_id TEXT NOT NULL REFERENCES purchase_groups (id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  rule TEXT NOT NULL,
  PRIMARY KEY (group_id, subject)
);
