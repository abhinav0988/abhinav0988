import { Stack as RouterStack, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { fmtDate, isoDate } from '@/core/format';
import { usePlanSkill, useRoadmap, type RoadmapItem } from '@/features/salary/api';
import { Notice } from '@/features/salary/components';
import { space } from '@/theme/tokens';
import { notify } from '@/ui/confirm';
import { DateField, SelectField } from '@/ui/fields';
import { Badge, Button, Card, ProgressBar, Row, Stack, Text, type BadgeTone } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { Sheet } from '@/ui/Sheet';
import { ErrorState, LoadingState } from '@/ui/states';

const STATUS: Record<RoadmapItem['status'], { label: string; tone: BadgeTone }> = {
  gap: { label: 'Gap', tone: 'danger' },
  needs_assessment: { label: 'Needs assessment', tone: 'warning' },
  strong: { label: 'Strong', tone: 'success' },
};
const EVIDENCE_LABEL: Record<string, string> = { employer: 'Employer work', project: 'Projects only', listed: 'Listed only', missing: 'Not on resume' };
const NEW_GOAL = '__new__';

function PlanSheet({ item, today, goals, defaultGoalTitle, onClose }: { item: RoadmapItem; today: string; goals: { id: string; title: string }[]; defaultGoalTitle: string; onClose: () => void }) {
  const plan = usePlanSkill();
  const [start, setStart] = useState(today);
  const [goal, setGoal] = useState(NEW_GOAL);
  const steps = [
    { day: 0, kind: 'Study', text: item.plan.study },
    { day: 2, kind: 'Mock assessment', text: item.plan.mock },
    { day: 4, kind: 'Revision', text: item.plan.revision },
    { day: 7, kind: 'Reassessment', text: item.plan.reassess },
  ];
  return (
    <Sheet visible onClose={onClose} title={`Plan: ${item.label}`}>
      <Stack gap={space.md}>
        <Text variant="small" tone="muted">
          Weak point: {item.plan.concept}
        </Text>
        {steps.map((s) => (
          <Card key={s.kind} style={{ padding: space.sm }}>
            <Text variant="caption" tone="muted">
              Day {s.day + 1}
            </Text>
            <Text variant="small">
              <Text variant="small" weight="700">
                {s.kind}:
              </Text>{' '}
              {s.text}
            </Text>
          </Card>
        ))}
        <DateField label="Start date" value={start} onChange={(v) => setStart(v < today ? today : v)} hint="Today or later" />
        <SelectField
          label="Link to goal"
          value={goal}
          required
          clearable={false}
          options={[{ value: NEW_GOAL, label: `${defaultGoalTitle} (create or reuse)` }, ...goals.map((g) => ({ value: g.id, label: g.title }))]}
          onChange={setGoal}
        />
        <Text variant="caption" tone="muted">
          Four tasks are added to My Schedule and linked to the goal and weak point. Reschedule them there if a day is full. Completing them does not guarantee a salary increase.
        </Text>
        <Row>
          <Button variant="secondary" title="Cancel" onPress={onClose} style={{ flex: 1 }} />
          <Button
            title="Add to My Schedule"
            icon="calendar-outline"
            loading={plan.isPending}
            style={{ flex: 1 }}
            onPress={() =>
              plan.mutate(
                { skill: item.key, startDate: start, ...(goal === NEW_GOAL ? { createGoal: true } : { targetId: goal }) },
                {
                  onSuccess: (r) => {
                    notify('Plan added', `Added ${r.tasks.length} tasks to My Schedule${r.goalCreated ? ' and created a goal' : ''}.`);
                    onClose();
                  },
                },
              )
            }
          />
        </Row>
      </Stack>
    </Sheet>
  );
}

/** Website Growth Roadmap tab: skill gaps ranked by evidence and demand, each plannable into My Schedule. */
export default function SalaryRoadmap() {
  const router = useRouter();
  const q = useRoadmap();
  const [planning, setPlanning] = useState<RoadmapItem | null>(null);
  const today = isoDate();
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingState rows={6} />;
  const d = q.data;

  return (
    <Screen testID="salary-roadmap-screen" onRefresh={() => q.refetch()}>
      <RouterStack.Screen options={{ title: 'Growth roadmap' }} />
      <Notice title="Skill-to-salary roadmap">
        {`Gaps combine your resume evidence, ProgressStack assessments, open weak points and ${
          d.demandSource === 'job_posts'
            ? `how often skills appear in your ${d.postsCount} saved job descriptions`
            : 'the core Node.js backend skill list (save job descriptions in Market research to rank by real demand)'
        }. Building a skill can make you a stronger candidate; it does not guarantee a higher offer.`}
      </Notice>
      {!d.hasResume ? <Notice tone="warn">Analyse your resume in My profile to separate employer experience from projects.</Notice> : null}
      {d.items.map((item) => {
        const pending = item.tasks.filter((t) => t.status === 'pending');
        const done = item.tasks.filter((t) => t.status === 'complete').length;
        return (
          <Card key={item.key} testID={`roadmap-${item.key}`}>
            <Stack gap={space.sm}>
              <Text weight="700">{item.label}</Text>
              <Row wrap gap={6}>
                <Badge label={STATUS[item.status].label} tone={STATUS[item.status].tone} />
                {item.evidence ? <Badge label={EVIDENCE_LABEL[item.evidence]} /> : null}
                {item.demand ? <Badge label={`In ${item.demand.pct}% of saved JDs`} tone="info" /> : null}
              </Row>
              <Text variant="caption" tone="muted">
                {item.reason}
                {item.assessed ? ` · assessed ${item.assessed.avg}% (${item.assessed.attempts}×)` : ''}
              </Text>
              {item.weakPoint ? (
                <View style={{ gap: 4 }}>
                  <Text variant="caption" tone="primary" accessibilityRole="link" onPress={() => router.push({ pathname: '/r/[resource]/[id]', params: { resource: 'weak-points', id: item.weakPoint!.id } })}>
                    Weak point: {item.weakPoint.title}
                  </Text>
                  <ProgressBar value={item.weakPoint.progress} height={6} label="Weak point progress" />
                </View>
              ) : null}
              {item.tasks.length ? (
                <Text variant="caption" tone="muted">
                  {done}/{item.tasks.length} roadmap tasks done
                  {pending[0]?.dueDate ? ` · next ${fmtDate(pending[0].dueDate)}` : ''}{' '}
                  <Text variant="caption" tone="primary" accessibilityRole="link" onPress={() => router.push('/schedule')}>
                    Open My Schedule
                  </Text>
                </Text>
              ) : null}
              <Button
                small
                variant={item.status === 'gap' ? 'primary' : 'secondary'}
                title={pending.length ? 'Planned' : 'Plan this skill'}
                disabled={pending.length > 0}
                onPress={() => setPlanning(item)}
                style={{ alignSelf: 'flex-start' }}
              />
            </Stack>
          </Card>
        );
      })}
      {planning ? <PlanSheet item={planning} today={today} goals={d.goals} defaultGoalTitle={d.defaultGoalTitle} onClose={() => setPlanning(null)} /> : null}
    </Screen>
  );
}
