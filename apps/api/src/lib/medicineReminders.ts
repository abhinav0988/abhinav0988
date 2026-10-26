/** Resolve a medicine-owned rule (including its snooze) without a schema migration. */
export async function medicineReminderPolicy(db: D1Database, userId: string, reminderId: string) {
    const id = reminderId.replace(/^snooze:/, '');
    if (!id.startsWith('medicine:'))
        return null;
    const row = await db.prepare("SELECT id, status, details FROM care_entries WHERE user_id = ? AND module = 'medicine' AND kind = 'item' AND substr(?,1,length(id)+10) = 'medicine:' || id || ':'").bind(userId, id).first<{
        id: string;
        status: string;
        details: string;
    }>();
    if (!row)
        return { enabled: false, endDate: '' };
    const details = JSON.parse(row.details) as Record<string, string | number>;
    return { enabled: row.status === 'active' && details.reminderEnabled === 'Yes', endDate: String(details.endDate ?? '') };
}
