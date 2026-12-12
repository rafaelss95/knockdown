ALTER TABLE activities ADD COLUMN updated_at TEXT;
ALTER TABLE activities ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE activities SET updated_at = created_at, updated_by = created_by;

ALTER TABLE bids ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE bids SET updated_by = created_by;

ALTER TABLE checklist_answers ADD COLUMN created_at TEXT;
ALTER TABLE checklist_answers ADD COLUMN created_by TEXT REFERENCES people (id);
UPDATE checklist_answers SET created_at = updated_at, created_by = updated_by;

ALTER TABLE comparables ADD COLUMN updated_at TEXT;
ALTER TABLE comparables ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE comparables SET updated_at = created_at, updated_by = created_by;

ALTER TABLE cost_lines ADD COLUMN updated_at TEXT;
ALTER TABLE cost_lines ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE cost_lines SET updated_at = created_at, updated_by = created_by;

ALTER TABLE deal_members ADD COLUMN created_at TEXT;
ALTER TABLE deal_members ADD COLUMN created_by TEXT REFERENCES people (id);
ALTER TABLE deal_members ADD COLUMN updated_at TEXT;
ALTER TABLE deal_members ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE deal_members
SET
  created_at = (SELECT created_at FROM opportunities WHERE opportunities.id = deal_members.opportunity_id),
  created_by = person_id,
  updated_at = (SELECT created_at FROM opportunities WHERE opportunities.id = deal_members.opportunity_id),
  updated_by = person_id;

ALTER TABLE debts ADD COLUMN updated_at TEXT;
ALTER TABLE debts ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE debts SET updated_at = created_at, updated_by = created_by;

ALTER TABLE decision_rules ADD COLUMN created_at TEXT;
ALTER TABLE decision_rules ADD COLUMN created_by TEXT REFERENCES people (id);
ALTER TABLE decision_rules ADD COLUMN updated_at TEXT;
ALTER TABLE decision_rules ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE decision_rules
SET
  created_at = (SELECT created_at FROM purchase_groups WHERE purchase_groups.id = decision_rules.group_id),
  created_by = (SELECT created_by FROM purchase_groups WHERE purchase_groups.id = decision_rules.group_id),
  updated_at = (SELECT created_at FROM purchase_groups WHERE purchase_groups.id = decision_rules.group_id),
  updated_by = (SELECT created_by FROM purchase_groups WHERE purchase_groups.id = decision_rules.group_id);

ALTER TABLE import_files ADD COLUMN updated_at TEXT;
ALTER TABLE import_files ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE import_files SET updated_at = created_at, updated_by = created_by;

ALTER TABLE invitations RENAME COLUMN invited_by TO created_by;
ALTER TABLE invitations ADD COLUMN updated_at TEXT;
ALTER TABLE invitations ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE invitations
SET
  updated_at = COALESCE(answered_at, created_at),
  updated_by = CASE
    WHEN answered_at IS NULL THEN created_by
    ELSE COALESCE((SELECT id FROM people WHERE people.email = invitations.email), created_by)
  END;

ALTER TABLE list_searches ADD COLUMN created_by TEXT REFERENCES people (id);
ALTER TABLE list_searches ADD COLUMN updated_at TEXT;
ALTER TABLE list_searches ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE list_searches SET created_by = person_id, updated_at = created_at, updated_by = person_id;

ALTER TABLE lot_field_records ADD COLUMN updated_at TEXT;
ALTER TABLE lot_field_records ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE lot_field_records SET updated_at = created_at, updated_by = created_by;

ALTER TABLE lot_versions ADD COLUMN updated_at TEXT;
ALTER TABLE lot_versions ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE lot_versions SET updated_at = created_at, updated_by = created_by;

ALTER TABLE memberships ADD COLUMN created_by TEXT REFERENCES people (id);
ALTER TABLE memberships ADD COLUMN updated_at TEXT;
ALTER TABLE memberships ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE memberships SET created_by = person_id, updated_at = created_at, updated_by = person_id;

ALTER TABLE notification_states ADD COLUMN created_at TEXT;
ALTER TABLE notification_states ADD COLUMN created_by TEXT REFERENCES people (id);
ALTER TABLE notification_states ADD COLUMN updated_at TEXT;
ALTER TABLE notification_states ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE notification_states
SET
  created_at = (SELECT created_at FROM activities WHERE activities.id = notification_states.activity_id),
  created_by = person_id,
  updated_at = (SELECT created_at FROM activities WHERE activities.id = notification_states.activity_id),
  updated_by = person_id;

ALTER TABLE opportunities ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE opportunities SET updated_by = COALESCE(archived_by, created_by);

ALTER TABLE people ADD COLUMN created_by TEXT REFERENCES people (id);
ALTER TABLE people ADD COLUMN updated_at TEXT;
ALTER TABLE people ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE people SET created_by = id, updated_at = COALESCE(notifications_read_at, created_at), updated_by = id;

ALTER TABLE professional_reviews ADD COLUMN updated_at TEXT;
ALTER TABLE professional_reviews ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE professional_reviews SET updated_at = created_at, updated_by = created_by;

ALTER TABLE purchase_groups ADD COLUMN updated_at TEXT;
ALTER TABLE purchase_groups ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE purchase_groups SET updated_at = created_at, updated_by = created_by;

ALTER TABLE sale_terms ADD COLUMN created_at TEXT;
ALTER TABLE sale_terms ADD COLUMN created_by TEXT REFERENCES people (id);
UPDATE sale_terms SET created_at = updated_at, created_by = updated_by;

ALTER TABLE sale_terms_versions ADD COLUMN updated_at TEXT;
ALTER TABLE sale_terms_versions ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE sale_terms_versions SET updated_at = created_at, updated_by = created_by;

ALTER TABLE scenarios ADD COLUMN created_at TEXT;
ALTER TABLE scenarios ADD COLUMN created_by TEXT REFERENCES people (id);
UPDATE scenarios SET created_at = updated_at, created_by = updated_by;

ALTER TABLE votes ADD COLUMN created_by TEXT REFERENCES people (id);
ALTER TABLE votes ADD COLUMN updated_at TEXT;
ALTER TABLE votes ADD COLUMN updated_by TEXT REFERENCES people (id);
UPDATE votes SET created_by = person_id, updated_at = created_at, updated_by = person_id;
