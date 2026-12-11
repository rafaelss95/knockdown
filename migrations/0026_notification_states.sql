CREATE TABLE notification_states (
  person_id TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  activity_id INTEGER NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
  is_read INTEGER NOT NULL,
  PRIMARY KEY (person_id, activity_id)
);
