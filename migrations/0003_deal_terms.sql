ALTER TABLE opportunities ADD COLUMN purchase_structure TEXT;

ALTER TABLE opportunities ADD COLUMN exit_rule TEXT NOT NULL DEFAULT '';
