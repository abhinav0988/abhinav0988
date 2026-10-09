import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { addDays, endOfMonth, format, parseISO, startOfMonth, startOfWeek } from 'date-fns';
import { CalendarClock, CheckCircle2, ExternalLink, NotebookPen, Pause, Pencil, Play, RotateCcw, SkipForward, Trash2, XCircle } from 'lucide-react';
import { labelOf, REMINDER_OFFSETS, type ScheduleKind, type ScheduleState } from '@progressstack/shared';
import { fmtMinutes, fmtTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useSubmitOnce } from '@/lib/useSubmitOnce';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/form';
import { Dialog, DialogContent } from '@/components/ui/overlay';
import { Badge } from '@/components/shared/badges';
import { checkConflicts, useTaskAction, type Conflicts, type ScheduleItem } from './api';

export const REMINDER_OPTIONS = REMINDER_OFFSETS.map((m) => ({ value: String(m), label: m === 60 ? '1 hour before' : `${m} minutes before` }));

export const KIND_META: Record<ScheduleKind, { label: string; color: string; dot: string; soft: string }> = {
  office: { label: 'Office', color: '#64748b', dot: 'bg-slate-500', soft: 'border-l-slate-400 bg-slate-50 dark:bg-slate-500/10' },
  study: { label: 'Study', color: '#3b82f6', dot: 'bg-blue-500', soft: 'border-l-blue-500 bg-blue-50 dark:bg-blue-500/10' },
  dsa: { label: 'DSA', color: '#8b5cf6', dot: 'bg-violet-500', soft: 'border-l-violet-500 bg-violet-50 dark:bg-violet-500/10' },
  system_design: { label: 'System Design', color: '#6366f1', dot: 'bg-indigo-500', soft: 'border-l-indigo-500 bg-indigo-50 dark:bg-indigo-500/10' },
  interview: { label: 'Interview Prep', color: '#f59e0b', dot: 'bg-amber-500', soft: 'border-l-amber-500 bg-amber-50 dark:bg-amber-500/10' },
  communication: { label: 'Communication', color: '#06b6d4', dot: 'bg-cyan-500', soft: 'border-l-cyan-500 bg-cyan-50 dark:bg-cyan-500/10' },
  application: { label: 'Job Applications', color: '#0ea5e9', dot: 'bg-sky-500', soft: 'border-l-sky-500 bg-sky-50 dark:bg-sky-500/10' },
  project: { label: 'Project', color: '#10b981', dot: 'bg-emerald-500', soft: 'border-l-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' },
  exercise: { label: 'Exercise', color: '#84cc16', dot: 'bg-lime-500', soft: 'border-l-lime-500 bg-lime-50 dark:bg-lime-500/10' },
  personal: { label: 'Personal', color: '#ec4899', dot: 'bg-pink-500', soft: 'border-l-pink-500 bg-pink-50 dark:bg-pink-500/10' },
  revision: { label: 'Revision', color: '#f97316', dot: 'bg-orange-500', soft: 'border-l-orange-500 bg-orange-50 dark:bg-orange-500/10' },
};

const STATE_TONE: Record<ScheduleState, Parameters<typeof Badge>[0]['tone']> = {
  pending: 'amber',
  in_progress: 'blue',
  paused: 'violet',
  completed: 'green',
  missed: 'red',
  skipped: 'slate',
  cancelled: 'slate',
};

export function StateBadge({ item, className }: { item: Pick<ScheduleItem, 'state' | 'overdue'>; className?: string }) {
  return (
    <span className={cn('inline-flex flex-wrap gap-1', className)}>
      <Badge tone={STATE_TONE[item.state]}>
        <span className="size-1.5 rounded-full bg-current opacity-70" />
        {labelOf(item.state)}
      </Badge>
      {item.overdue && item.state !== 'missed' && <Badge tone="red">Overdue</Badge>}
    </span>
  );
}

export function KindDot({ kind, className }: { kind: ScheduleKind; className?: string }) {
  return <span className={cn('inline-block size-2 shrink-0 rounded-full', KIND_META[kind].dot, className)} aria-hidden />;
}

export const plannedMin = (i: { durationMin: number | null }) => (i.durationMin && i.durationMin > 0 ? i.durationMin : 30);
export const isOpen = (s: ScheduleState) => s === 'pending' || s === 'missed' || s === 'in_progress' || s === 'paused';
export const timeRange = (i: Pick<ScheduleItem, 'dueTime' | 'durationMin'>) => {
  if (!i.dueTime) return 'Any time';
  const [h, m] = i.dueTime.split(':').map(Number);
  const end = h * 60 + m + plannedMin(i);
  const endStr = `${String(Math.floor(end / 60) % 24).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
  return `${fmtTime(i.dueTime)} – ${fmtTime(endStr)}`;
};

export const iso = (d: Date) => format(d, 'yyyy-MM-dd');
/** Today's date in the account timezone, which the API also uses for missed/overdue rules. */
export const todayIn = (tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const shiftDate = (date: string, days: number) => iso(addDays(parseISO(date), days));
export const weekRange = (date: string, weekStartsOn: 0 | 1 = 1) => {
  const s = startOfWeek(parseISO(date), { weekStartsOn });
  return { from: iso(s), to: iso(addDays(s, 6)) };
};
export const monthRange = (date: string) => ({ from: iso(startOfMonth(parseISO(date))), to: iso(endOfMonth(parseISO(date))) });
export const dayLabel = (date: string, pattern = 'EEE, d MMM') => format(parseISO(date), pattern);
export const datesBetween = (from: string, to: string) => {
  const out: string[] = [];
  for (let d = from; d <= to; d = shiftDate(d, 1)) out.push(d);
  return out;
};

/** Links from a schedule item to the goal and topic it advances. */
export function ItemLinks({ item }: { item: ScheduleItem }) {
  return (
    <>
      {item.targetId && (
        <Link to={`/targets?id=${item.targetId}`} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
          <ExternalLink className="size-3" /> {item.targetTitle ?? 'Goal'}
        </Link>
      )}
      {item.studyTopicId && (
        <Link to={`/study-plan?id=${item.studyTopicId}`} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
          <ExternalLink className="size-3" /> {item.topicName ?? 'Topic'}
        </Link>
      )}
    </>
  );
}

type DialogKind = 'skip' | 'reschedule' | 'notes' | null;

/** Lifecycle buttons for one task. Nothing is completed automatically; each change is an explicit click. */
export function TaskActions({
  item,
  compact = false,
  onEdit,
  onDelete,
  extra,
}: {
  item: ScheduleItem;
  compact?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  extra?: ReactNode;
}) {
  const action = useTaskAction();
  const [dialog, setDialog] = useState<DialogKind>(null);
  const run = (a: string) => action.mutate({ id: item.id, action: a });
  const size = compact ? 'sm' : 'default';
  const busy = action.isPending;
  const s = item.state;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {(s === 'pending' || s === 'missed') && (
        <Button size={size} variant="outline" onClick={() => run('start')} disabled={busy}>
          <Play /> Start
        </Button>
      )}
      {s === 'in_progress' && (
        <Button size={size} variant="outline" onClick={() => run('pause')} disabled={busy}>
          <Pause /> Pause
        </Button>
      )}
      {s === 'paused' && (
        <Button size={size} variant="outline" onClick={() => run('resume')} disabled={busy}>
          <Play /> Resume
        </Button>
      )}
      {isOpen(s) && (
        <Button size={size} variant="gradient" onClick={() => run('complete')} disabled={busy}>
          <CheckCircle2 /> Complete
        </Button>
      )}
      {isOpen(s) && (
        <Button size={size} variant="ghost" onClick={() => setDialog('reschedule')} disabled={busy}>
          <CalendarClock /> Reschedule
        </Button>
      )}
      {isOpen(s) && (
        <Button size={size} variant="ghost" onClick={() => setDialog('skip')} disabled={busy}>
          <SkipForward /> Skip
        </Button>
      )}
      {!isOpen(s) && (
        <Button size={size} variant="ghost" onClick={() => run('reopen')} disabled={busy}>
          <RotateCcw /> Reopen
        </Button>
      )}
      <Button size={size} variant="ghost" onClick={() => setDialog('notes')} aria-label="Notes">
        <NotebookPen /> {!compact && 'Notes'}
      </Button>
      {onEdit && (
        <Button size={compact ? 'icon-sm' : 'icon'} variant="ghost" onClick={onEdit} aria-label="Edit task">
          <Pencil />
        </Button>
      )}
      {onDelete && (
        <Button size={compact ? 'icon-sm' : 'icon'} variant="ghost" onClick={onDelete} aria-label="Delete task">
          <Trash2 />
        </Button>
      )}
      {extra}
      <SkipDialog item={item} open={dialog === 'skip'} onClose={() => setDialog(null)} />
      <RescheduleDialog item={item} open={dialog === 'reschedule'} onClose={() => setDialog(null)} />
      <NotesDialog item={item} open={dialog === 'notes'} onClose={() => setDialog(null)} />
    </div>
  );
}

export function SkipDialog({ item, open, onClose, cancel = false }: { item: ScheduleItem; open: boolean; onClose: () => void; cancel?: boolean }) {
  const action = useTaskAction();
  const once = useSubmitOnce();
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (open) setReason('');
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={cancel ? 'Cancel task' : 'Skip task'} description={item.title} icon={cancel ? <XCircle /> : <SkipForward />}>
        <form
          className="space-y-4"
          onSubmit={once(async (e: React.FormEvent) => {
            e.preventDefault();
            await action.mutateAsync({ id: item.id, action: cancel ? 'cancel' : 'skip', reason: cancel ? undefined : reason.trim() });
            onClose();
          })}
        >
          {!cancel && (
            <Field label="Reason" required>
              <Input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Office ran late" maxLength={300} />
            </Field>
          )}
          {cancel && <p className="text-sm text-muted-foreground">The task stays in history as cancelled and stops counting as missed.</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Back
            </Button>
            <Button type="submit" variant="gradient" loading={action.isPending} disabled={!cancel && !reason.trim()}>
              {cancel ? 'Cancel task' : 'Skip task'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ConflictNotice({ result }: { result: Conflicts | null }) {
  if (!result?.conflicts.length) return null;
  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
      <p className="font-medium">This slot overlaps on a {labelOf(result.template)} day:</p>
      <ul className="mt-1 list-disc pl-5">
        {result.conflicts.map((c, i) => (
          <li key={i}>
            {c.kind === 'task' ? `Task: ${c.label}` : c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Debounced conflict check against office hours, breaks and other timed tasks. */
export function useConflictCheck(date: string, time: string, durationMin: number, excludeTaskId?: string | null) {
  const [result, setResult] = useState<Conflicts | null>(null);
  useEffect(() => {
    if (!date || !/^\d{2}:\d{2}$/.test(time) || !durationMin) {
      setResult(null);
      return;
    }
    let live = true;
    const t = setTimeout(() => {
      checkConflicts({ date, time, durationMin, excludeTaskId })
        .then((r) => live && setResult(r))
        .catch(() => live && setResult(null));
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [date, time, durationMin, excludeTaskId]);
  return result;
}

export function RescheduleDialog({ item, open, onClose, initial }: { item: ScheduleItem; open: boolean; onClose: () => void; initial?: { date: string; time: string | null } }) {
  const action = useTaskAction();
  const once = useSubmitOnce();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  useEffect(() => {
    if (open) {
      setDate(initial?.date ?? item.dueDate ?? '');
      setTime(initial?.time ?? item.dueTime ?? '');
    }
  }, [open, initial?.date, initial?.time, item.dueDate, item.dueTime]);
  const conflicts = useConflictCheck(open ? date : '', time, plannedMin(item), item.id);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Reschedule" description={item.title} icon={<CalendarClock />}>
        <form
          className="space-y-4"
          onSubmit={once(async (e: React.FormEvent) => {
            e.preventDefault();
            await action.mutateAsync({ id: item.id, action: 'reschedule', date, time: time || null });
            onClose();
          })}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date" required>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </Field>
            <Field label="Time">
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </div>
          {item.state === 'missed' && <p className="text-xs text-muted-foreground">This counts as miss #{(item.missCount ?? 0) + 1} for this task.</p>}
          <ConflictNotice result={conflicts} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Back
            </Button>
            <Button type="submit" variant="gradient" loading={action.isPending} disabled={!date}>
              Reschedule
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NotesDialog({ item, open, onClose }: { item: ScheduleItem; open: boolean; onClose: () => void }) {
  const action = useTaskAction();
  const once = useSubmitOnce();
  const [notes, setNotes] = useState('');
  useEffect(() => {
    if (open) setNotes(item.notes ?? '');
  }, [open, item.notes]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Task notes" description={item.title} icon={<NotebookPen />}>
        <form
          className="space-y-4"
          onSubmit={once(async (e: React.FormEvent) => {
            e.preventDefault();
            await action.mutateAsync({ id: item.id, action: 'notes', notes: notes.trim() || null });
            onClose();
          })}
        >
          <Textarea rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} placeholder="What you covered, blockers, links..." />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Back
            </Button>
            <Button type="submit" variant="gradient" loading={action.isPending}>
              Save notes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** One task row used by the timeline, agenda and missed lists. */
export function ItemRow({
  item,
  onEdit,
  onDelete,
  showDate = false,
  children,
}: {
  item: ScheduleItem;
  onEdit?: () => void;
  onDelete?: () => void;
  showDate?: boolean;
  children?: ReactNode;
}) {
  const meta = KIND_META[item.kind];
  return (
    <li className={cn('rounded-xl border border-l-4 p-3', meta.soft, item.state === 'in_progress' && 'ring-2 ring-primary/40')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className={cn('text-sm font-medium break-words', (item.state === 'completed' || item.state === 'skipped' || item.state === 'cancelled') && 'text-muted-foreground line-through')}>
            {item.title}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {showDate && item.dueDate && <span>{dayLabel(item.dueDate)}</span>}
            <span>{timeRange(item)}</span>
            <span className="inline-flex items-center gap-1">
              <KindDot kind={item.kind} /> {meta.label}
            </span>
            {item.liveMin > 0 && <span>Tracked {fmtMinutes(item.liveMin)}</span>}
            {(item.missCount ?? 0) > 0 && <span className="text-red-500">Missed {item.missCount}×</span>}
            {item.skipReason && <span>Reason: {item.skipReason}</span>}
            <ItemLinks item={item} />
          </div>
          {item.notes && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground italic">{item.notes}</p>}
        </div>
        <StateBadge item={item} />
      </div>
      <div className="mt-2">
        <TaskActions item={item} compact onEdit={onEdit} onDelete={onDelete} />
      </div>
      {children}
    </li>
  );
}
