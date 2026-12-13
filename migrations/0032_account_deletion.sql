ALTER TABLE people ADD COLUMN account_deleted_at TEXT;
ALTER TABLE purchase_groups ADD COLUMN is_deleted INTEGER NOT NULL DEFAULT 0;
