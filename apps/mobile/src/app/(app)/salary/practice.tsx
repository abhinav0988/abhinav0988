import type { AttemptComparison, NegotiationScenarioKey, StructurePart } from '@progressstack/shared';
import { Stack as RouterStack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { relativeTime } from '@/core/format';
import { usePractice, usePracticeHistory, useScenarios, type PracticeResult } from '@/features/salary/api';
import { Bullets, Notice } from '@/features/salary/components';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { SelectField, SwitchField, TextField } from '@/ui/fields';
import { Badge, Button, Card, Divider, Icon, ProgressBar, Row, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, LoadingState } from '@/ui/states';

const PART_LABEL: Record<StructurePart, string> = { acknowledge: 'Acknowledge', evidence: 'Evidence', ask: 'Ask', close: 'Close' };

function ScoreBar({ label, value }: { label: string; value: number }) {
  const { colors } = useTheme();
  const color = value >= 75 ? colors.success : value >= 55 ? colors.warning : colors.danger;
  return (
    <View style={{ gap: 4 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="caption" tone="muted">
          {label}
        </Text>
        <Text variant="caption" weight="700">
          {value}
        </Text>
      </Row>
      <ProgressBar value={value} color={color} label={label} />
    </View>
  );
}

function LanguageCoach({ r, onRetry }: { r: PracticeResult; onRetry: (text: string) => void }) {
  const { colors } = useTheme();
  const l = r.language;
  if (!l) return null;
  const tips = [...l.clarity, ...l.confidence];
  return (
    <Card testID="language-feedback">
      <Stack gap={space.sm}>
        <Row>
          <Icon name="text-outline" size={18} color={colors.primary} />
          <Text variant="title" style={{ flex: 1 }}>
            Language & delivery
          </Text>
        </Row>
        <Text variant="caption" tone="muted">
          Separate from the negotiation scores above
        </Text>
        {l.corrections.length ? (
          <Stack gap={space.xs}>
            <Text variant="small" weight="700">
              Grammar & phrasing
            </Text>
            {l.corrections.map((c) => (
              <View key={c.rule}>
                <Text variant="small">
                  <Text variant="small" tone="danger" style={{ textDecorationLine: 'line-through' }}>
                    {c.original}
                  </Text>
                  {' → '}
                  <Text variant="small" tone="success" weight="600">
                    {c.corrected}
                  </Text>
                </Text>
                <Text variant="caption" tone="muted">
                  {c.why}
                </Text>
              </View>
            ))}
          </Stack>
        ) : (
          <Text variant="caption" tone="muted">
            No grammar problems detected.
          </Text>
        )}
        {l.vocabulary.length ? (
          <Stack gap={space.xs}>
            <Text variant="small" weight="700">
              Professional vocabulary
            </Text>
            {l.vocabulary.map((v) => (
              <Text key={v.instead} variant="caption">
                Instead of “{v.instead}”, try “{v.use}”. <Text variant="caption" tone="muted">{v.why}</Text>
              </Text>
            ))}
          </Stack>
        ) : null}
        {tips.length ? (
          <Stack gap={space.xs}>
            <Text variant="small" weight="700">
              Clarity & confidence
            </Text>
            <Bullets items={tips} />
          </Stack>
        ) : null}
        <Text variant="small" weight="700">
          Answer structure
        </Text>
        <Row wrap gap={6}>
          {(['acknowledge', 'evidence', 'ask', 'close'] as const).map((p) => {
            const has = l.structure.present.includes(p);
            return <Badge key={p} label={`${has ? '✓' : '○'} ${PART_LABEL[p]}`} tone={has ? 'success' : 'neutral'} />;
          })}
        </Row>
        {l.structure.tip ? (
          <Text variant="caption" tone="muted">
            {l.structure.tip}
          </Text>
        ) : null}
        <View style={{ backgroundColor: colors.muted, borderRadius: radius.md, padding: space.md, gap: space.xs }}>
          <Text variant="small" weight="700">
            Your answer, polished
          </Text>
          <Text testID="improved-answer">{l.improved}</Text>
          <Text variant="caption" tone="faint">
            Built only from your own words and your saved profile. Replace anything in [brackets] with real details.
          </Text>
          <Button small variant="secondary" icon="refresh" title="Retry with this version" onPress={() => onRetry(l.improved)} style={{ alignSelf: 'flex-start' }} />
        </View>
      </Stack>
    </Card>
  );
}

function Comparison({ c }: { c: AttemptComparison }) {
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  return (
    <Card testID="attempt-comparison">
      <Text variant="small" weight="700">
        Compared with your previous attempt ({relativeTime(c.previousAt)})
      </Text>
      <Text variant="small">
        Overall score {c.previousOverall} → {c.previousOverall + c.overallDelta} ({sign(c.overallDelta)})
        {c.issuesDelta !== null && c.previousIssues !== null ? ` · language issues ${c.previousIssues} → ${c.previousIssues + c.issuesDelta}` : ''}
      </Text>
      {c.fixed.length ? (
        <Text variant="small" tone="success">
          Fixed: {c.fixed.map((f) => `“${f}”`).join(', ')}
        </Text>
      ) : null}
      {c.repeated.length ? (
        <Text variant="small" tone="warning">
          Still to fix: {c.repeated.map((f) => `“${f}”`).join(', ')}
        </Text>
      ) : null}
    </Card>
  );
}

function Feedback({ r, onRetry }: { r: PracticeResult; onRetry: (text: string) => void }) {
  const { colors } = useTheme();
  const [hindi, setHindi] = useState(false);
  return (
    <Stack gap={space.md}>
      <Card>
        <Row gap={space.lg}>
          <View style={{ alignItems: 'center' }}>
            <Text variant="display" testID="practice-overall">
              {r.scores.overall}
            </Text>
            <Text variant="caption" tone="muted">
              Overall
            </Text>
          </View>
          <View style={{ flex: 1, gap: space.sm }}>
            <ScoreBar label="Clarity" value={r.scores.clarity} />
            <ScoreBar label="Professionalism" value={r.scores.professionalism} />
            <ScoreBar label="Negotiation strategy" value={r.scores.strategy} />
          </View>
        </Row>
      </Card>
      {r.honesty.length ? (
        <View style={{ backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: space.md, gap: 4 }}>
          <Row>
            <Icon name="shield-outline" size={18} color={colors.danger} />
            <Text weight="700" tone="danger">
              Honesty check
            </Text>
          </Row>
          {r.honesty.map((h) => (
            <Text key={h} variant="small" tone="danger">
              • {h}
            </Text>
          ))}
        </View>
      ) : null}
      {r.unsupported.length ? (
        <Notice tone="warn" title="Claims you may need to support">
          <Bullets items={r.unsupported} tone="warning" />
        </Notice>
      ) : null}
      <Card>
        <Text variant="small" weight="700">
          What worked
        </Text>
        {r.strengths.length ? (
          r.strengths.map((s) => (
            <Row key={s} style={{ alignItems: 'flex-start' }}>
              <Icon name="checkmark-circle" size={16} color={colors.success} />
              <Text variant="small" style={{ flex: 1 }}>
                {s}
              </Text>
            </Row>
          ))
        ) : (
          <Text variant="caption" tone="muted">
            Nothing yet — see the suggestions.
          </Text>
        )}
        <Divider />
        <Text variant="small" weight="700" style={{ marginTop: space.sm }}>
          Improve
        </Text>
        {r.improvements.map((s) => (
          <Row key={s} style={{ alignItems: 'flex-start' }}>
            <Icon name="alert-circle-outline" size={16} color={colors.warning} />
            <Text variant="small" style={{ flex: 1 }}>
              {s}
            </Text>
          </Row>
        ))}
      </Card>
      <View style={{ backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: space.md, gap: space.xs }}>
        <Text weight="700" tone="primary">
          A stronger response
        </Text>
        <Text>{r.suggested}</Text>
        <Text variant="caption" tone="muted">
          Text in [brackets] is for you to fill with real details. Only use claims you can prove.
        </Text>
      </View>
      <Card>
        <Text variant="small" weight="700">
          Why it may work
        </Text>
        <Text variant="small" tone="muted">
          {r.why}
        </Text>
        <Text variant="small" tone="primary" accessibilityRole="button" onPress={() => setHindi((v) => !v)} style={{ marginTop: space.sm }}>
          {hindi ? 'Hide Hindi explanation' : 'Explain in Hindi'}
        </Text>
        {hindi ? (
          <Text variant="small" style={{ marginTop: space.xs }}>
            {r.hindi}
          </Text>
        ) : null}
      </Card>
      <LanguageCoach r={r} onRetry={onRetry} />
      {r.comparison ? <Comparison c={r.comparison} /> : null}
      {r.assessmentId ? (
        <Text variant="caption" tone="muted">
          Recorded as a communication assessment{r.scores.overall < 70 ? '; a weak point and revision were updated.' : '.'}
        </Text>
      ) : null}
    </Stack>
  );
}

/** Website HR Negotiation Practice tab: two HR turns per scenario, rule-based server feedback. */
export default function SalaryPractice() {
  const { colors } = useTheme();
  const scenarios = useScenarios();
  const history = usePracticeHistory();
  const practice = usePractice();
  const [key, setKey] = useState<NegotiationScenarioKey>('expected_ctc');
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState('');
  const [track, setTrack] = useState(true);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    setTurn(0);
    setAnswer('');
    setResult(null);
  }, [key]);

  if (scenarios.isError) return <ErrorState error={scenarios.error} onRetry={() => scenarios.refetch()} />;
  if (!scenarios.data) return <LoadingState rows={6} />;
  const items = scenarios.data.items;
  const ctx = scenarios.data.context;
  const current = items.find((s) => s.key === key) ?? items[0];
  const stats = new Map((history.data?.stats ?? []).map((s) => [s.scenario, s]));
  const past = (history.data?.items ?? []).filter((i) => i.scenario === current.key).slice(0, 5);

  const submit = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const r = await practice.mutateAsync({ scenario: current.key, turn, answer, track }).catch(() => null);
      if (r) setResult(r);
    } finally {
      busy.current = false;
    }
  };
  const restart = (nextTurn: number) => {
    setTurn(nextTurn);
    setAnswer('');
    setResult(null);
  };

  return (
    <Screen testID="salary-practice-screen" onRefresh={() => Promise.all([scenarios.refetch(), history.refetch()])}>
      <RouterStack.Screen options={{ title: 'HR negotiation practice' }} />
      {!ctx.hasProfile || !ctx.hasResume ? (
        <Notice tone="warn">
          {`${!ctx.hasProfile ? 'Add your salary profile' : 'Analyse your resume'} so the coach can check your answers against your real figures and experience. Until then, claims cannot be verified.`}
        </Notice>
      ) : null}
      <SelectField
        label="HR scenario"
        value={current.key}
        clearable={false}
        required
        testID="practice-scenario"
        options={items.map((s, i) => {
          const st = stats.get(s.key);
          return { value: s.key, label: `${i + 1}. ${s.title}`, description: st ? `Best ${st.best} · ${st.attempts} attempt${st.attempts === 1 ? '' : 's'}` : 'Not practised' };
        })}
        onChange={(v) => setKey(v as NegotiationScenarioKey)}
      />
      <Card>
        <Stack gap={space.md}>
          <Row>
            <Text variant="title" style={{ flex: 1 }}>
              {current.title}
            </Text>
            <Badge label={`Question ${turn + 1} of 2`} />
          </Row>
          <Text variant="small" tone="muted">
            {current.summary}
          </Text>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text variant="caption" weight="700" tone="primary">
                HR
              </Text>
            </View>
            <View style={{ flex: 1, backgroundColor: colors.muted, borderRadius: radius.md, padding: space.md }}>
              <Text testID="hr-question">{current.questions[turn]}</Text>
            </View>
          </Row>
          <TextField
            label="Your answer"
            value={answer}
            onChangeText={setAnswer}
            multiline
            editable={!result}
            placeholder="Type your answer as you would say it in professional English…"
            testID="practice-answer"
          />
          <SwitchField label="Track score in Communication & Weak Points" value={track} onChange={setTrack} />
          {!result ? (
            <Button title="Get feedback" icon="sparkles-outline" loading={practice.isPending} disabled={!answer.trim()} onPress={submit} testID="practice-submit" />
          ) : (
            <Row wrap>
              <Button variant="secondary" icon="refresh" title="Try again" onPress={() => setResult(null)} />
              {turn === 0 ? <Button title="Next HR reply" icon="arrow-forward" onPress={() => restart(1)} /> : <Button title="Restart scenario" icon="repeat" onPress={() => restart(0)} />}
            </Row>
          )}
        </Stack>
      </Card>

      {result ? (
        <Feedback
          r={result}
          onRetry={(text) => {
            setAnswer(text);
            setResult(null);
          }}
        />
      ) : null}

      {past.length ? (
        <Card>
          <Text variant="small" weight="700" style={{ marginBottom: space.sm }}>
            Recent attempts
          </Text>
          {past.map((p) => (
            <Row key={p.id} style={{ paddingVertical: 4 }}>
              <Text variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
                Q{p.turn + 1}: {p.answer}
              </Text>
              <Text variant="caption">
                <Text variant="caption" weight="700">
                  {p.overall}
                </Text>{' '}
                · {relativeTime(p.createdAt)}
              </Text>
            </Row>
          ))}
        </Card>
      ) : null}
      <Text variant="caption" tone="faint">
        Feedback is rule-based: it checks length, tone, the tactics HR expects in this scenario, and whether your claims match your own records. It never suggests misstating your salary, offers or
        experience.
      </Text>
    </Screen>
  );
}
