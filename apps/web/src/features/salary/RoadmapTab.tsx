import { useState } from 'react';
import { Link } from 'react-router';
import { CalendarCheck2, Route, Target } from 'lucide-react';
import { fmtDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { Card, CardHeader, Progress, Skeleton } from '@/components/ui/misc';
import { Dialog, DialogContent } from '@/components/ui/overlay';
import { Badge } from '@/components/shared/badges';
import { QueryError } from '@/components/shared/QueryState';
import { usePlanSkill, useRoadmap, type RoadmapItem } from './api';
import { Notice } from './shared';

const STATUS: Record<RoadmapItem['status'], { label: string; tone: 'red' | 'amber' | 'green' }> = {
  gap: { label: 'Gap', tone: 'red' },
  needs_assessment: { label: 'Needs assessment', tone: 'amber' },
  strong: { label: 'Strong', tone: 'green' },
};
const EVIDENCE_LABEL: Record<string, string> = { employer: 'Employer work', project: 'Projects only', listed: 'Listed only', missing: 'Not on resume' };

function PlanDialog({ item, today, goals, defaultGoalTitle, onClose }: { item: RoadmapItem; today: string; goals: { id: string; title: string }[]; defaultGoalTitle: string; onClose: () => void }) {
  const plan = usePlanSkill();
  const [start, setStart] = useState(today);
  const [goal, setGoal] = useState('__new__');
  const steps = [
    { day: 0, kind: 'Study', text: item.plan.study },
    { day: 2, kind: 'Mock assessment', text: item.plan.mock },
    { day: 4, kind: 'Revision', text: item.plan.revision },
    { day: 7, kind: 'Reassessment', text: item.plan.reassess },
  ];
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={`Plan: ${item.label}`} description={`Weak point: ${item.plan.concept}`} icon={<Route />} className="max-w-xl">
        <ol className="space-y-2">
          {steps.map((s) => (
            <li key={s.kind} className="flex gap-3 rounded-xl border px-3 py-2 text-sm">
              <span className="w-24 shrink-0 text-xs text-muted-foreground">Day {s.day + 1}</span>
              <span>
                <span className="font-medium">{s.kind}:</span> {s.text}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Start date">
            <Input type="date" value={start} min={today} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="Link to goal">
            <Select value={goal} onChange={(e) => setGoal(e.target.value)} options={[{ value: '__new__', label: `${defaultGoalTitle} (create or reuse)` }, ...goals.map((g) => ({ value: g.id, label: g.title }))]} />
          </Field>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Four tasks are added to My Schedule and linked to the goal and weak point. Reschedule them there if a day is full. Completing them does not guarantee a salary increase.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="gradient"
            loading={plan.isPending}
            onClick={async () => {
              await plan.mutateAsync({ skill: item.key, startDate: start, ...(goal === '__new__' ? { createGoal: true } : { targetId: goal }) });
              onClose();
            }}
          >
            Add to My Schedule
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function RoadmapTab({ today }: { today: string }) {
  const q = useRoadmap();
  const [planning, setPlanning] = useState<RoadmapItem | null>(null);
  if (q.isLoading) return <Skeleton className="h-96" />;
  if (q.isError) return <QueryError error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data!;

  return (
    <div className="space-y-4">
      <Notice title="Skill-to-salary roadmap">
        Gaps combine your resume evidence, ProgressStack assessments, open weak points and {d.demandSource === 'job_posts' ? `how often skills appear in your ${d.postsCount} saved job descriptions` : 'the core Node.js backend skill list (save job descriptions in Market Research to rank by real demand)'}. Building a skill can make you a stronger candidate; it does not guarantee a higher offer.
      </Notice>
      {!d.hasResume && <Notice tone="warn">Analyse your resume in My Profile to separate employer experience from projects.</Notice>}
      <Card>
        <CardHeader title="Career growth roadmap" subtitle="Plan study, a mock assessment, revision and reassessment for each gap" icon={<Target className="size-5 text-primary" />} />
        <ul className="divide-y px-3 pb-3 sm:px-5">
          {d.items.map((item) => {
            const pending = item.tasks.filter((t) => t.status === 'pending');
            const done = item.tasks.filter((t) => t.status === 'complete').length;
            return (
              <li key={item.key} className="flex flex-col gap-3 py-3 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{item.label}</p>
                    <Badge tone={STATUS[item.status].tone}>{STATUS[item.status].label}</Badge>
                    {item.evidence && <Badge tone="slate">{EVIDENCE_LABEL[item.evidence]}</Badge>}
                    {item.demand && <Badge tone="blue">In {item.demand.pct}% of saved JDs</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.reason}
                    {item.assessed && ` · assessed ${item.assessed.avg}% (${item.assessed.attempts}×)`}
                  </p>
                  {item.weakPoint && (
                    <Link to="/weak-points" className="mt-1 flex max-w-xs items-center gap-2 text-xs text-primary hover:underline">
                      Weak point: {item.weakPoint.title}
                      <Progress value={item.weakPoint.progress} className="w-16" />
                    </Link>
                  )}
                  {item.tasks.length > 0 && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarCheck2 className="size-3.5" />
                      {done}/{item.tasks.length} roadmap tasks done
                      {pending[0]?.dueDate && ` · next ${fmtDate(pending[0].dueDate)}`}
                      <Link to="/schedule?tab=calendar" className="ml-1 text-primary hover:underline">
                        Open My Schedule
                      </Link>
                    </p>
                  )}
                </div>
                <Button size="sm" variant={item.status === 'gap' ? 'gradient' : 'outline'} disabled={pending.length > 0} className={cn(pending.length > 0 && 'opacity-60')} onClick={() => setPlanning(item)}>
                  {pending.length > 0 ? 'Planned' : 'Plan this skill'}
                </Button>
              </li>
            );
          })}
        </ul>
      </Card>
      {planning && <PlanDialog item={planning} today={today} goals={d.goals} defaultGoalTitle={d.defaultGoalTitle} onClose={() => setPlanning(null)} />}
    </div>
  );
}
