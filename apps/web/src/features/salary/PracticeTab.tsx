import { useEffect, useState } from 'react';
import { CheckCircle2, CircleAlert, Languages, MessageSquareText, RotateCcw, ShieldAlert, Sparkles, SpellCheck, UserRound } from 'lucide-react';
import type { AttemptComparison, NegotiationScenarioKey, StructurePart } from '@progressstack/shared';
import { timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useSubmitOnce } from '@/lib/useSubmitOnce';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/form';
import { Card, CardHeader, Progress, Skeleton, Switch } from '@/components/ui/misc';
import { Badge } from '@/components/shared/badges';
import { QueryError } from '@/components/shared/QueryState';
import { usePractice, usePracticeHistory, useScenarios, type PracticeResult } from './api';
import { Notice } from './shared';

const scoreTone = (n: number) => (n >= 75 ? 'bg-emerald-500' : n >= 55 ? 'bg-amber-500' : 'bg-red-500');

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{value}</span>
      </div>
      <Progress value={value} barClassName={scoreTone(value)} />
    </div>
  );
}

const PART_LABEL: Record<StructurePart, string> = { acknowledge: 'Acknowledge', evidence: 'Evidence', ask: 'Ask', close: 'Close' };

function LanguageCoach({ r, onRetry }: { r: PracticeResult; onRetry: (text: string) => void }) {
  const l = r.language;
  if (!l) return null;
  return (
    <section className="space-y-3 rounded-xl border p-3" data-testid="language-feedback" aria-labelledby="language-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="language-heading" className="flex items-center gap-1.5 text-sm font-medium">
          <SpellCheck className="size-4 text-primary" /> Language & delivery
        </h3>
        <span className="text-xs text-muted-foreground">Separate from the negotiation scores above</span>
      </div>

      {l.corrections.length ? (
        <div>
          <p className="mb-1 text-xs font-medium">Grammar & phrasing</p>
          <ul className="space-y-1.5 text-xs">
            {l.corrections.map((c) => (
              <li key={c.rule}>
                <span className="rounded bg-red-100 px-1 text-red-900 line-through dark:bg-red-500/20 dark:text-red-100">{c.original}</span>
                {' → '}
                <span className="rounded bg-emerald-100 px-1 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-100">{c.corrected}</span>
                <span className="block text-muted-foreground">{c.why}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">No grammar problems detected.</p>
      )}

      {l.vocabulary.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-medium">Professional vocabulary</p>
          <ul className="space-y-1 text-xs">
            {l.vocabulary.map((v) => (
              <li key={v.instead}>
                Instead of “{v.instead}”, try “{v.use}”. <span className="text-muted-foreground">{v.why}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {[...l.clarity, ...l.confidence].length > 0 && (
        <div>
          <p className="mb-1 text-xs font-medium">Clarity & confidence</p>
          <ul className="list-disc space-y-0.5 pl-4 text-xs">
            {[...l.clarity, ...l.confidence].map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <p className="mb-1 text-xs font-medium">Answer structure</p>
        <div className="flex flex-wrap gap-1.5">
          {(['acknowledge', 'evidence', 'ask', 'close'] as const).map((p) => (
            <Badge key={p} tone={l.structure.present.includes(p) ? 'green' : 'slate'}>
              {l.structure.present.includes(p) ? '✓' : '○'} {PART_LABEL[p]}
            </Badge>
          ))}
        </div>
        {l.structure.tip && <p className="mt-1 text-xs text-muted-foreground">{l.structure.tip}</p>}
      </div>

      <div className="rounded-lg bg-muted/60 p-2.5">
        <p className="mb-1 text-xs font-medium">Your answer, polished</p>
        <p className="text-sm leading-relaxed" data-testid="improved-answer">
          {l.improved}
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">Built only from your own words and your saved profile. Replace anything in [brackets] with real details.</p>
        <Button size="sm" variant="outline" className="mt-2" onClick={() => onRetry(l.improved)}>
          <RotateCcw /> Retry with this version
        </Button>
      </div>
    </section>
  );
}

function Comparison({ c }: { c: AttemptComparison }) {
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  return (
    <div className="rounded-xl border p-3 text-xs" data-testid="attempt-comparison">
      <p className="mb-1 text-sm font-medium">Compared with your previous attempt ({timeAgo(c.previousAt)})</p>
      <p>
        Overall score {c.previousOverall} → {c.previousOverall + c.overallDelta} ({sign(c.overallDelta)})
        {c.issuesDelta !== null && c.previousIssues !== null && (
          <>
            {' · '}language issues {c.previousIssues} → {c.previousIssues + c.issuesDelta}
          </>
        )}
      </p>
      {c.fixed.length > 0 && <p className="mt-1 text-emerald-700 dark:text-emerald-300">Fixed: {c.fixed.map((f) => `“${f}”`).join(', ')}</p>}
      {c.repeated.length > 0 && <p className="mt-1 text-amber-700 dark:text-amber-300">Still to fix: {c.repeated.map((f) => `“${f}”`).join(', ')}</p>}
    </div>
  );
}

function Feedback({ r, onRetry }: { r: PracticeResult; onRetry: (text: string) => void }) {
  const [hindi, setHindi] = useState(false);
  return (
    <div className="space-y-4" aria-live="polite">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border p-3 text-center sm:col-span-1">
          <p className="text-3xl font-bold tabular-nums">{r.scores.overall}</p>
          <p className="text-xs text-muted-foreground">Overall</p>
        </div>
        <div className="space-y-2 sm:col-span-3">
          <ScoreBar label="Clarity" value={r.scores.clarity} />
          <ScoreBar label="Professionalism" value={r.scores.professionalism} />
          <ScoreBar label="Negotiation strategy" value={r.scores.strategy} />
        </div>
      </div>

      {r.honesty.length > 0 && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-100">
          <p className="flex items-center gap-1.5 font-medium">
            <ShieldAlert className="size-4" /> Honesty check
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px]">
            {r.honesty.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
      )}
      {r.unsupported.length > 0 && (
        <Notice tone="warn" title="Claims you may need to support">
          <ul className="list-disc space-y-0.5 pl-4">
            {r.unsupported.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </Notice>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="mb-1 text-sm font-medium">What worked</p>
          {r.strengths.length ? (
            <ul className="space-y-1 text-xs">
              {r.strengths.map((s) => (
                <li key={s} className="flex gap-1.5">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                  {s}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">Nothing yet — see the suggestions.</p>
          )}
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">Improve</p>
          <ul className="space-y-1 text-xs">
            {r.improvements.map((s) => (
              <li key={s} className="flex gap-1.5">
                <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-xl bg-primary-soft/60 p-3">
        <p className="mb-1 flex items-center gap-1.5 text-sm font-medium text-primary">
          <Sparkles className="size-4" /> A stronger response
        </p>
        <p className="text-sm leading-relaxed">{r.suggested}</p>
        <p className="mt-2 text-xs text-muted-foreground">Text in [brackets] is for you to fill with real details. Only use claims you can prove.</p>
      </div>
      <div>
        <p className="text-sm font-medium">Why it may work</p>
        <p className="text-sm text-muted-foreground">{r.why}</p>
        <button type="button" className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline" onClick={() => setHindi((v) => !v)}>
          <Languages className="size-3.5" /> {hindi ? 'Hide Hindi explanation' : 'Explain in Hindi'}
        </button>
        {hindi && (
          <p lang="hi" className="mt-1 rounded-lg bg-muted/60 p-2 text-sm leading-relaxed">
            {r.hindi}
          </p>
        )}
      </div>
      <LanguageCoach r={r} onRetry={onRetry} />
      {r.comparison && <Comparison c={r.comparison} />}
      {r.assessmentId && <p className="text-xs text-muted-foreground">Recorded as a communication assessment{r.scores.overall < 70 ? '; a weak point and revision were updated.' : '.'}</p>}
    </div>
  );
}

export function PracticeTab() {
  const scenarios = useScenarios();
  const history = usePracticeHistory();
  const practice = usePractice();
  const [key, setKey] = useState<NegotiationScenarioKey>('expected_ctc');
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState('');
  const [track, setTrack] = useState(true);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const once = useSubmitOnce();

  useEffect(() => {
    setTurn(0);
    setAnswer('');
    setResult(null);
  }, [key]);

  if (scenarios.isLoading) return <Skeleton className="h-96" />;
  if (scenarios.isError) return <QueryError error={scenarios.error} onRetry={() => scenarios.refetch()} />;
  const items = scenarios.data!.items;
  const ctx = scenarios.data!.context;
  const current = items.find((s) => s.key === key)!;
  const stats = new Map((history.data?.stats ?? []).map((s) => [s.scenario, s]));
  const past = (history.data?.items ?? []).filter((i) => i.scenario === key).slice(0, 5);

  const submit = once(async () => {
    const r = await practice.mutateAsync({ scenario: key, turn, answer, track }).catch(() => null);
    if (r) setResult(r);
  });

  return (
    <div className="space-y-4">
      {(!ctx.hasProfile || !ctx.hasResume) && (
        <Notice tone="warn">
          {!ctx.hasProfile ? 'Add your salary profile' : 'Analyse your resume'} so the coach can check your answers against your real figures and experience. Until then, claims cannot be verified.
        </Notice>
      )}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader title="HR scenarios" subtitle="Practise each one until it feels natural" />
          <ul className="space-y-1 px-2 pb-3">
            {items.map((s, i) => {
              const st = stats.get(s.key);
              return (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => setKey(s.key)}
                    className={cn('flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left transition', key === s.key ? 'bg-primary-soft text-primary' : 'hover:bg-muted')}
                    aria-current={key === s.key}
                  >
                    <span className="mt-0.5 text-xs text-muted-foreground tabular-nums">{i + 1}.</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{s.title}</span>
                      <span className="block text-[11px] text-muted-foreground">{st ? `Best ${st.best} · ${st.attempts} attempt${st.attempts === 1 ? '' : 's'}` : 'Not practised'}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardHeader
            title={current.title}
            subtitle={current.summary}
            icon={<MessageSquareText className="size-5 text-primary" />}
            action={
              <Badge tone="slate">
                Question {turn + 1} of 2
              </Badge>
            }
          />
          <div className="space-y-4 px-3 pb-5 sm:px-5">
            <div className="flex items-start gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">HR</span>
              <p className="rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-sm" data-testid="hr-question">
                {current.questions[turn]}
              </p>
            </div>
            <div className="flex items-start gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-200">
                <UserRound className="size-4" />
              </span>
              <div className="flex-1 space-y-2">
                <Textarea
                  rows={5}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer as you would say it in professional English…"
                  aria-label="Your answer"
                  disabled={Boolean(result)}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Switch checked={track} onCheckedChange={setTrack} aria-label="Track in Weak Points" /> Track score in Communication & Weak Points
                  </label>
                  {!result ? (
                    <Button variant="gradient" loading={practice.isPending} disabled={!answer.trim()} onClick={submit}>
                      Get feedback
                    </Button>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setResult(null);
                        }}
                      >
                        <RotateCcw /> Try again
                      </Button>
                      {turn === 0 ? (
                        <Button
                          variant="gradient"
                          onClick={() => {
                            setTurn(1);
                            setAnswer('');
                            setResult(null);
                          }}
                        >
                          Next HR reply
                        </Button>
                      ) : (
                        <Button
                          variant="gradient"
                          onClick={() => {
                            setTurn(0);
                            setAnswer('');
                            setResult(null);
                          }}
                        >
                          Restart scenario
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {result && (
              <Feedback
                r={result}
                onRetry={(text) => {
                  setAnswer(text);
                  setResult(null);
                }}
              />
            )}

            {past.length > 0 && (
              <div className="border-t pt-3">
                <p className="mb-2 text-sm font-medium">Recent attempts</p>
                <ul className="space-y-1.5">
                  {past.map((p) => (
                    <li key={p.id} className="flex items-start justify-between gap-3 text-xs">
                      <span className="line-clamp-1 min-w-0 text-muted-foreground">
                        Q{p.turn + 1}: {p.answer}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        <span className="font-semibold">{p.overall}</span> · {timeAgo(p.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              Feedback is rule-based: it checks length, tone, the tactics HR expects in this scenario, and whether your claims match your own records. It never suggests misstating your salary, offers or experience.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
