-- Additive workflow storage. Do not apply to development/production without approval.
CREATE TABLE care_audit_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 entry_id TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('created','updated','deleted')),
 before_json TEXT, after_json TEXT,
 created_at INTEGER NOT NULL
);
CREATE INDEX idx_care_audit_entry ON care_audit_events(user_id,entry_id,id);
-- Capture the mutation in the same SQLite statement as the source record change.
CREATE TRIGGER care_medicine_created AFTER INSERT ON care_entries WHEN NEW.module = 'medicine' BEGIN
 INSERT INTO care_audit_events(user_id,entry_id,action,after_json,created_at)
 VALUES(NEW.user_id,NEW.id,'created',json_object('title',NEW.title,'kind',NEW.kind,'status',NEW.status,'amount',NEW.amount,'date',NEW.date,'time',NEW.time,'parentId',NEW.parent_id,'details',json(NEW.details),'notes',NEW.notes),NEW.created_at);
END;
CREATE TRIGGER care_medicine_updated AFTER UPDATE ON care_entries WHEN NEW.module = 'medicine' AND (OLD.status != NEW.status OR OLD.amount != NEW.amount OR OLD.details != NEW.details OR OLD.notes != NEW.notes OR OLD.date != NEW.date OR OLD.time != NEW.time OR OLD.title != NEW.title OR OLD.parent_id IS NOT NEW.parent_id) BEGIN
 INSERT INTO care_audit_events(user_id,entry_id,action,before_json,after_json,created_at)
 VALUES(NEW.user_id,NEW.id,'updated',json_object('title',OLD.title,'kind',OLD.kind,'status',OLD.status,'amount',OLD.amount,'date',OLD.date,'time',OLD.time,'parentId',OLD.parent_id,'details',json(OLD.details),'notes',OLD.notes),json_object('title',NEW.title,'kind',NEW.kind,'status',NEW.status,'amount',NEW.amount,'date',NEW.date,'time',NEW.time,'parentId',NEW.parent_id,'details',json(NEW.details),'notes',NEW.notes),NEW.updated_at);
END;
CREATE TRIGGER care_medicine_deleted BEFORE DELETE ON care_entries WHEN OLD.module = 'medicine' BEGIN
 INSERT INTO care_audit_events(user_id,entry_id,action,before_json,created_at)
 VALUES(OLD.user_id,OLD.id,'deleted',json_object('title',OLD.title,'kind',OLD.kind,'status',OLD.status,'amount',OLD.amount,'date',OLD.date,'time',OLD.time,'parentId',OLD.parent_id,'details',json(OLD.details),'notes',OLD.notes),CAST(unixepoch('subsec') * 1000 AS INTEGER));
END;
CREATE TABLE care_meal_items (
 entry_id TEXT NOT NULL REFERENCES care_entries(id) ON DELETE CASCADE,
 position INTEGER NOT NULL, name TEXT NOT NULL, quantity REAL NOT NULL, unit TEXT NOT NULL,
 basis_quantity REAL NOT NULL, calories REAL NOT NULL, protein REAL NOT NULL, carbs REAL NOT NULL,
 fat REAL NOT NULL, fiber REAL NOT NULL, sugar REAL NOT NULL, sodium REAL NOT NULL,
 PRIMARY KEY(entry_id,position)
);
CREATE TABLE care_workout_sets (
 entry_id TEXT NOT NULL REFERENCES care_entries(id) ON DELETE CASCADE,
 position INTEGER NOT NULL, exercise TEXT NOT NULL, reps INTEGER NOT NULL, weight REAL NOT NULL,
 unit TEXT NOT NULL, completed INTEGER NOT NULL, rest_seconds INTEGER NOT NULL,
 PRIMARY KEY(entry_id,position)
);
-- Child rows are an indexed projection of validated entry input. Replacements are atomic.
CREATE TRIGGER care_meal_insert AFTER INSERT ON care_entries WHEN NEW.module = 'food' AND json_type(NEW.details,'$.mealItems') = 'text' BEGIN
 INSERT INTO care_meal_items SELECT NEW.id, CAST(j.key AS INTEGER), json_extract(j.value,'$.name'), json_extract(j.value,'$.quantity'), json_extract(j.value,'$.unit'), json_extract(j.value,'$.basisQuantity'), json_extract(j.value,'$.calories'), json_extract(j.value,'$.protein'), json_extract(j.value,'$.carbs'), json_extract(j.value,'$.fat'), json_extract(j.value,'$.fiber'), json_extract(j.value,'$.sugar'), json_extract(j.value,'$.sodium') FROM json_each(json_extract(NEW.details,'$.mealItems')) j;
END;
CREATE TRIGGER care_meal_update AFTER UPDATE OF details ON care_entries WHEN NEW.module = 'food' BEGIN
 DELETE FROM care_meal_items WHERE entry_id = NEW.id;
 INSERT INTO care_meal_items SELECT NEW.id, CAST(j.key AS INTEGER), json_extract(j.value,'$.name'), json_extract(j.value,'$.quantity'), json_extract(j.value,'$.unit'), json_extract(j.value,'$.basisQuantity'), json_extract(j.value,'$.calories'), json_extract(j.value,'$.protein'), json_extract(j.value,'$.carbs'), json_extract(j.value,'$.fat'), json_extract(j.value,'$.fiber'), json_extract(j.value,'$.sugar'), json_extract(j.value,'$.sodium') FROM json_each(COALESCE(json_extract(NEW.details,'$.mealItems'),'[]')) j;
END;
CREATE TRIGGER care_sets_insert AFTER INSERT ON care_entries WHEN NEW.module = 'fitness' AND json_type(NEW.details,'$.workoutSets') = 'text' BEGIN
 INSERT INTO care_workout_sets SELECT NEW.id, CAST(j.key AS INTEGER), json_extract(j.value,'$.exercise'), json_extract(j.value,'$.reps'), json_extract(j.value,'$.weight'), json_extract(j.value,'$.unit'), json_extract(j.value,'$.completed'), json_extract(j.value,'$.restSeconds') FROM json_each(json_extract(NEW.details,'$.workoutSets')) j;
END;
CREATE TRIGGER care_sets_update AFTER UPDATE OF details ON care_entries WHEN NEW.module = 'fitness' BEGIN
 DELETE FROM care_workout_sets WHERE entry_id = NEW.id;
 INSERT INTO care_workout_sets SELECT NEW.id, CAST(j.key AS INTEGER), json_extract(j.value,'$.exercise'), json_extract(j.value,'$.reps'), json_extract(j.value,'$.weight'), json_extract(j.value,'$.unit'), json_extract(j.value,'$.completed'), json_extract(j.value,'$.restSeconds') FROM json_each(COALESCE(json_extract(NEW.details,'$.workoutSets'),'[]')) j;
END;
