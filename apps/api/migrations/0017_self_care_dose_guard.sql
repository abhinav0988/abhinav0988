-- Reject new duplicate scheduled doses without deleting/reconciling legacy data.
-- Apply only to disposable test DBs until migration approval is given.
CREATE INDEX idx_care_dose_slot ON care_entries(user_id,parent_id,date,time)
 WHERE module = 'medicine' AND kind = 'log';
CREATE TRIGGER care_dose_duplicate_insert BEFORE INSERT ON care_entries
 WHEN NEW.module = 'medicine' AND NEW.kind = 'log' AND NEW.parent_id IS NOT NULL AND NEW.status != 'cancelled'
 AND EXISTS (SELECT 1 FROM care_entries WHERE user_id = NEW.user_id AND module = 'medicine' AND kind = 'log'
   AND parent_id = NEW.parent_id AND date = NEW.date AND time = NEW.time AND status != 'cancelled' AND id != NEW.id)
 BEGIN SELECT RAISE(ABORT, 'CARE_DUPLICATE_DOSE'); END;
CREATE TRIGGER care_dose_duplicate_update BEFORE UPDATE ON care_entries
 WHEN NEW.module = 'medicine' AND NEW.kind = 'log' AND NEW.parent_id IS NOT NULL AND NEW.status != 'cancelled'
 AND (NEW.parent_id IS NOT OLD.parent_id OR NEW.date != OLD.date OR NEW.time != OLD.time OR OLD.status = 'cancelled')
 AND EXISTS (SELECT 1 FROM care_entries WHERE user_id = NEW.user_id AND module = 'medicine' AND kind = 'log'
   AND parent_id = NEW.parent_id AND date = NEW.date AND time = NEW.time AND status != 'cancelled' AND id != NEW.id)
 BEGIN SELECT RAISE(ABORT, 'CARE_DUPLICATE_DOSE'); END;
