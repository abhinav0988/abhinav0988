import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { StudyTopic } from '@progressstack/shared';
import { api } from '@/lib/api';
import { todayStr } from '@/lib/format';
import { Button } from '@/components/ui/button';
export function StudyTaskForm({ topics, onSaved }: { topics: StudyTopic[]; onSaved: () => void }) {
  const qc = useQueryClient(),
    operation = useRef<{ key: string; id: string } | null>(null),
    [topic, setTopic] = useState(''),
    [subtopic, setSubtopic] = useState(''),
    [type, setType] = useState('Study'),
    [date, setDate] = useState(todayStr()),
    [time, setTime] = useState('09:00'),
    [duration, setDuration] = useState('45'),
    [notes, setNotes] = useState(''),
    [reminder, setReminder] = useState(false),
    t = topics.find((t) => t.id === topic),
    save = useMutation({
      mutationFn: () => {
        const body = {
            title: `${type}: ${subtopic || t?.name || 'Study session'}`,
            category: type === 'Revision' ? 'revision' : 'study',
            studyTopicId: topic,
            dueDate: date,
            dueTime: time,
            durationMin: Number(duration),
            notes,
            reminderMin: reminder ? 0 : null,
          },
          key = JSON.stringify(body);
        if (operation.current?.key !== key) operation.current = { key, id: crypto.randomUUID() };
        return api.post('/tasks/study-session', { ...body, operationId: operation.current.id });
      },
      onSuccess: async () => {
        await qc.invalidateQueries();
        onSaved();
      },
    });
  return (
    <form
      className="study-practice"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <label>
        Topic
        <select
          aria-label="Topic"
          required
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            setSubtopic('');
          }}
        >
          <option value="">Select topic</option>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Subtopic
        <select aria-label="Subtopic" value={subtopic} onChange={(e) => setSubtopic(e.target.value)}>
          <option value="">Whole topic</option>
          {t?.milestones?.map((m) => (
            <option key={m.id} value={m.title}>
              {m.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Date
        <input aria-label="Date" required type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label>
        Start Time
        <input aria-label="Start Time" required type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <label>
        Duration (minutes)
        <input aria-label="Duration (minutes)" required type="number" min="1" max="1440" value={duration} onChange={(e) => setDuration(e.target.value)} />
      </label>
      <label>
        Type
        <select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)}>
          {['Study', 'Practice', 'Revision', 'Test'].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        Notes
        <textarea aria-label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <label>
        <input aria-label="Set Reminder" type="checkbox" checked={reminder} onChange={(e) => setReminder(e.target.checked)} /> Set Reminder
      </label>
      {save.error && <p role="alert">{save.error.message}</p>}
      <Button type="submit" disabled={save.isPending || !topic}>
        Save Study Task
      </Button>
    </form>
  );
}
