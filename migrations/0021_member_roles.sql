ALTER TABLE memberships ADD COLUMN role TEXT NOT NULL DEFAULT 'partner';

UPDATE memberships
SET role = 'admin'
WHERE person_id = (
  SELECT created_by FROM purchase_groups WHERE purchase_groups.id = memberships.group_id
);
