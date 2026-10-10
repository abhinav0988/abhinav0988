import { useEffect, useState } from 'react';
import { CalendarCog, Pencil, Plus, Repeat, Trash2, X } from 'lucide-react';
import { SCHEDULE_TEMPLATE_KEYS, labelOf, type ScheduleTemplateKey } from '@progressstack/shared';
import { fmtTime, todayStr } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, Skeleton, Switch } from '@/components/ui/misc';
import { Badge } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { QueryError } from '@/components/shared/QueryState';
import { useDeleteRecurrence, useRecurrences, useSaveSettings, useSettings, type Recurrence, type ScheduleSettings, type Template } from './api';
import { DOW, RecurrenceSheet } from './RecurrenceSheet';
import { dayLabel } from './shared';

const TEMPLATE_HELP: Record<ScheduleTemplateKey, string> = {
  weekday: 'Office day',
  saturday: 'Not assumed free; set work hours if you work Saturdays',
  sunday: 'Rest and catch-up',
  leave: 'Holiday or leave',
  interview: 'Used automatically on days with an interview',
  busy: 'Long office day or travel',
  recovery: 'Sick, exhausted, or after a hard week: rest first, one light task',
};

const templateOptions = SCHEDULE_TEMPLATE_KEYS.map((k) => ({ value: k, label: labelOf(k) }));

export function RoutinesTab() {
  const { data, isLoading, isError, error, refetch } = useSettings();
  const save = useSaveSettings();
  const [draft, setDraft] = useState<ScheduleSettings | null>(null);
  const [overrideDate, setOverrideDate] = useState(todayStr());
  const [overrideKey, setOverrideKey] = useState<ScheduleTemplateKey>('leave');
  useEffect(() => {
    if (data) setDraft(structuredClone(data));
  }, [data]);

  if (isError) return <QueryError error={error} onRetry={() => refetch()} />;
  if (isLoading || !draft) return <Skeleton className="h-96" />;

  const dirty = JSON.stringify(draft) !== JSON.stringify(data);
  const setTpl = (key: ScheduleTemplateKey, patch: Partial<Template>) => setDraft({ ...draft, templates: { ...draft.templates, [key]: { ...draft.templates[key], ...patch } } });

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Routine templates"
          subtitle="Office hours, study windows and daily limits. Recovery and conflict checks use these."
          icon={<CalendarCog className="size-5 text-primary" />}
          action={
            <div className="flex gap-2">
              {dirty && (
                <Button size="sm" variant="outline" onClick={() => setDraft(structuredClone(data!))}>
                  Discard
                </Button>
              )}
              <Button size="sm" variant="gradient" disabled={!dirty} loading={save.isPending} onClick={() => save.mutate(draft)}>
                Save routine
              </Button>
            </div>
          }
        />
        <div className="space-y-5 px-3 pb-5 sm:px-5">
          <label className="flex items-start gap-3 rounded-xl border p-3 text-sm">
            <Switch checked={draft.autoRecover} onCheckedChange={(v) => setDraft({ ...draft, autoRecover: v })} className="mt-0.5" />
            <span>
              <span className="font-medium">Automatic recovery</span>
              <span className="block text-muted-foreground">
                When on, the hourly job moves missed study, practice and application tasks into the next free slot. When off, missed work waits for you on
                the Missed & Overdue tab.
              </span>
            </span>
          </label>

          <div>
            <p className="mb-2 text-sm font-semibold">Weekly pattern</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {DOW.map((d, i) => (
                <Field key={d} label={d}>
                  <Select
                    options={templateOptions}
                    value={draft.dayMap[i]}
                    onChange={(e) => {
                      const dayMap = [...draft.dayMap];
                      dayMap[i] = e.target.value as ScheduleTemplateKey;
                      setDraft({ ...draft, dayMap });
                    }}
                  />
                </Field>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">One-off days</p>
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Date">
                <Input type="date" value={overrideDate} onChange={(e) => setOverrideDate(e.target.value)} />
              </Field>
              <Field label="Use template">
                <Select options={templateOptions} value={overrideKey} onChange={(e) => setOverrideKey(e.target.value as ScheduleTemplateKey)} />
              </Field>
              <Button
                variant="outline"
                disabled={!overrideDate}
                onClick={() => setDraft({ ...draft, overrides: { ...draft.overrides, [overrideDate]: overrideKey } })}
              >
                <Plus /> Add
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Object.entries(draft.overrides)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([date, key]) => (
                  <Badge key={date} tone="violet">
                    {dayLabel(date, 'EEE d MMM')}: {labelOf(key)}
                    <button
                      type="button"
                      aria-label={`Remove override for ${date}`}
                      onClick={() => {
                        const overrides = { ...draft.overrides };
                        delete overrides[date];
                        setDraft({ ...draft, overrides });
                      }}
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              {!Object.keys(draft.overrides).length && <p className="text-xs text-muted-foreground">No one-off days. Add leave, interview or busy days here.</p>}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
            {SCHEDULE_TEMPLATE_KEYS.map((key) => (
              <TemplateEditor key={key} name={key} tpl={draft.templates[key]} onChange={(p) => setTpl(key, p)} />
            ))}
          </div>
        </div>
      </Card>
      <RecurrenceList />
    </div>
  );
}

function TemplateEditor({ name, tpl, onChange }: { name: ScheduleTemplateKey; tpl: Template; onChange: (p: Partial<Template>) => void }) {
  return (
    <div className="space-y-3 rounded-xl border p-3">
      <div>
        <p className="font-semibold">{labelOf(name)}</p>
        <p className="text-xs text-muted-foreground">{TEMPLATE_HELP[name]}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Work start" hint="Empty = no office">
          <Input type="time" value={tpl.workStart ?? ''} onChange={(e) => onChange({ workStart: e.target.value || null })} />
        </Field>
        <Field label="Work end">
          <Input type="time" value={tpl.workEnd ?? ''} onChange={(e) => onChange({ workEnd: e.target.value || null })} />
        </Field>
        <Field label="Study from">
          <Input type="time" value={tpl.studyStart} onChange={(e) => onChange({ studyStart: e.target.value })} />
        </Field>
        <Field label="Study until">
          <Input type="time" value={tpl.studyEnd} onChange={(e) => onChange({ studyEnd: e.target.value })} />
        </Field>
        <Field label="Commute (min each way)">
          <Input type="number" min={0} max={240} value={tpl.commuteMin} onChange={(e) => onChange({ commuteMin: Number(e.target.value) || 0 })} />
        </Field>
        <Field label="Max tasks / day">
          <Input type="number" min={1} max={30} value={tpl.maxTasks} onChange={(e) => onChange({ maxTasks: Number(e.target.value) || 1 })} />
        </Field>
        <Field label="Study target (min)" className="col-span-2">
          <Input type="number" min={0} max={1440} step={15} value={tpl.studyTargetMin} onChange={(e) => onChange({ studyTargetMin: Number(e.target.value) || 0 })} />
        </Field>
      </div>
      <div>
        <p className="mb-1 text-xs font-medium">Breaks and personal commitments</p>
        <ul className="space-y-1.5">
          {tpl.blocks.map((b, i) => (
            <li key={i} className="flex items-center gap-1.5">
              <Input
                aria-label="Block label"
                value={b.label}
                onChange={(e) => onChange({ blocks: tpl.blocks.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })}
                className="min-w-0 flex-1"
              />
              <Input aria-label="Block start" type="time" value={b.start} className="w-28" onChange={(e) => onChange({ blocks: tpl.blocks.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)) })} />
              <Input aria-label="Block end" type="time" value={b.end} className="w-28" onChange={(e) => onChange({ blocks: tpl.blocks.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)) })} />
              <Button size="icon-sm" variant="ghost" aria-label="Remove block" onClick={() => onChange({ blocks: tpl.blocks.filter((_, j) => j !== i) })}>
                <X />
              </Button>
            </li>
          ))}
        </ul>
        <Button size="sm" variant="ghost" className="mt-1" disabled={tpl.blocks.length >= 10} onClick={() => onChange({ blocks: [...tpl.blocks, { label: 'Break', start: '13:00', end: '14:00' }] })}>
          <Plus /> Add block
        </Button>
      </div>
    </div>
  );
}

function RecurrenceList() {
  const { data, isLoading, isError, error, refetch } = useRecurrences();
  const remove = useDeleteRecurrence();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Recurrence | null>(null);
  const [creating, setCreating] = useState(false);
  return (
    <Card>
      <CardHeader
        title="Recurring schedules"
        subtitle="Occurrences are created four weeks ahead. Deleting one occurrence never brings it back."
        icon={<Repeat className="size-5 text-primary" />}
        action={
          <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
            <Plus /> Add recurring
          </Button>
        }
      />
      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton className="m-4 h-24" />
      ) : !data?.items.length ? (
        <EmptyState icon={<Repeat />} title="No recurring schedules" description="Set up daily English practice, DSA blocks or weekly reviews once instead of adding them every day." />
      ) : (
        <ul className="divide-y">
          {data.items.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-3 py-3 sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {r.title} {!r.active && <Badge>Paused</Badge>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {r.daysOfWeek.map((d) => DOW[d]).join(', ')} · {fmtTime(r.startTime)} for {r.durationMin} min · {labelOf(r.category)} · from {dayLabel(r.startDate, 'd MMM')}
                  {r.endDate ? ` to ${dayLabel(r.endDate, 'd MMM yyyy')}` : ''}
                </p>
              </div>
              <Button size="icon-sm" variant="ghost" aria-label="Edit recurring schedule" onClick={() => setEditing(r)}>
                <Pencil />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Delete recurring schedule"
                onClick={async () => {
                  if (await confirm({ message: `Delete "${r.title}" and its upcoming occurrences that have not been started? Past and completed occurrences are kept.` })) {
                    remove.mutate({ id: r.id, removeFuture: true });
                  }
                }}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <RecurrenceSheet
        open={creating || Boolean(editing)}
        recurrence={editing}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
      />
    </Card>
  );
}
