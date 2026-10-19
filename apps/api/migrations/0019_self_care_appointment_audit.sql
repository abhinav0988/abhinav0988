-- Additive appointment history; apply only to disposable QA until rollout is approved.
CREATE TRIGGER care_appointment_created AFTER INSERT ON care_entries WHEN NEW.module = 'appointments' AND NEW.kind = 'log' BEGIN
 INSERT INTO care_audit_events(user_id,entry_id,action,after_json,created_at)
 VALUES(NEW.user_id,NEW.id,'created',json_object('title',NEW.title,'kind',NEW.kind,'status',NEW.status,'amount',NEW.amount,'date',NEW.date,'time',NEW.time,'parentId',NEW.parent_id,'details',json(NEW.details),'notes',NEW.notes),NEW.created_at);
END;
CREATE TRIGGER care_appointment_updated AFTER UPDATE ON care_entries WHEN NEW.module = 'appointments' AND NEW.kind = 'log' AND (OLD.status != NEW.status OR OLD.date != NEW.date OR OLD.time != NEW.time OR OLD.notes != NEW.notes OR OLD.details != NEW.details OR OLD.title != NEW.title) BEGIN
 INSERT INTO care_audit_events(user_id,entry_id,action,before_json,after_json,created_at)
 VALUES(NEW.user_id,NEW.id,'updated',json_object('title',OLD.title,'kind',OLD.kind,'status',OLD.status,'amount',OLD.amount,'date',OLD.date,'time',OLD.time,'parentId',OLD.parent_id,'details',json(OLD.details),'notes',OLD.notes),json_object('title',NEW.title,'kind',NEW.kind,'status',NEW.status,'amount',NEW.amount,'date',NEW.date,'time',NEW.time,'parentId',NEW.parent_id,'details',json(NEW.details),'notes',NEW.notes),NEW.updated_at);
END;
CREATE TRIGGER care_appointment_deleted BEFORE DELETE ON care_entries WHEN OLD.module = 'appointments' AND OLD.kind = 'log' BEGIN
 INSERT INTO care_audit_events(user_id,entry_id,action,before_json,created_at)
 VALUES(OLD.user_id,OLD.id,'deleted',json_object('title',OLD.title,'kind',OLD.kind,'status',OLD.status,'amount',OLD.amount,'date',OLD.date,'time',OLD.time,'parentId',OLD.parent_id,'details',json(OLD.details),'notes',OLD.notes),CAST(unixepoch('subsec') * 1000 AS INTEGER));
END;
