CREATE TABLE care_entries (
 id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 module TEXT NOT NULL CHECK(module IN ('medicine','water','food','fitness','skincare','sleep','reading','study','health','appointments','habits')),
 kind TEXT NOT NULL CHECK(kind IN ('log','item')), title TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
 amount REAL NOT NULL CHECK(amount >= 0), status TEXT NOT NULL CHECK(status IN ('planned','completed','skipped','cancelled','active','paused')),
 file_key TEXT, file_name TEXT,
 parent_id TEXT REFERENCES care_entries(id) ON DELETE SET NULL, notes TEXT NOT NULL DEFAULT '', details TEXT NOT NULL DEFAULT '{}',
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX idx_care_user_module_date ON care_entries(user_id,module,date);
CREATE INDEX idx_care_parent ON care_entries(parent_id);
CREATE TABLE care_goals (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, module TEXT NOT NULL, target REAL NOT NULL CHECK(target > 0),
 updated_at INTEGER NOT NULL, PRIMARY KEY(user_id,module)
);
CREATE TABLE care_reminders (
 id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 module TEXT NOT NULL, title TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
 repeat TEXT NOT NULL CHECK(repeat IN ('once','daily','weekly')), enabled INTEGER NOT NULL DEFAULT 1,
 timezone TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX idx_care_reminder_user ON care_reminders(user_id);
