ALTER TABLE care_entries ADD COLUMN repeat TEXT NOT NULL DEFAULT 'none' CHECK(repeat IN ('none','daily','weekly'));
CREATE INDEX idx_care_routines ON care_entries(kind, status, repeat);
