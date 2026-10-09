import { BarChart3, Briefcase, FileText, Handshake, LineChart, MessageSquareText, Route } from 'lucide-react';
import { fmtLpa, salaryLabel } from '@progressstack/shared';
import { fmtDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/misc';
import { Badge } from '@/components/shared/badges';
import { HBarList } from '@/components/shared/charts';
import { useBenchmarks, useOffers, useRoadmap, type Summary } from './api';
import { Calculator } from './Calculator';
import { FreshnessBadge, Notice, OFFER_TONE, pctText, RangeChart, SourceLink } from './shared';

const SCENARIO_TONE: Record<string, string> = {
  conservative: 'border-blue-200 bg-blue-50/60 dark:border-blue-500/30 dark:bg-blue-500/10',
  target: 'border-violet-200 bg-violet-50/60 dark:border-violet-500/30 dark:bg-violet-500/10',
  stretch: 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/10',
};

export function OverviewTab({ summary, go }: { summary: Summary; go: (tab: string) => void }) {
  const benchmarks = useBenchmarks();
  const offers = useOffers();
  const roadmap = useRoadmap();
  const e = summary.engine;
  const used = new Set(e.used);
  const usedRows = (benchmarks.data?.items ?? []).filter((b) => used.has(b.id));

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Salary comparison"
            subtitle={`${salaryLabel(e.salaryType)} · your pay against comparable benchmarks`}
            icon={<BarChart3 className="size-5 text-primary" />}
            action={
              <Button size="sm" variant="ghost" onClick={() => go('market')}>
                Market research
              </Button>
            }
          />
          <div className="space-y-4 px-3 pb-5 sm:px-5">
            {benchmarks.isLoading ? (
              <Skeleton className="h-40" />
            ) : !usedRows.length ? (
              <EmptyState
                icon={<BarChart3 />}
                title="Insufficient market data"
                description={e.reasons.join(' ') || 'Add dated benchmarks to compare your pay.'}
                action={
                  <Button size="sm" variant="gradient" onClick={() => go('market')}>
                    Add benchmarks
                  </Button>
                }
              />
            ) : (
              <RangeChart
                current={e.current}
                target={e.salaryType === 'total_cash' ? summary.profile?.targetCtc : null}
                rows={[
                  ...usedRows.map((b) => ({
                    key: b.id,
                    label: `${b.role}${b.company ? ` · ${b.company}` : ''}`,
                    sub: `${salaryLabel(b.source)} · ${b.location} · ${fmtDate(b.retrievedDate)}`,
                    min: b.minAnnual,
                    mid: b.medianAnnual,
                    max: b.maxAnnual,
                  })),
                  ...(e.market
                    ? [{ key: 'market', label: 'Comparable range', sub: `Median of ${e.market.count} benchmarks`, min: e.market.low, mid: e.market.mid, max: e.market.high, tone: 'bg-violet-400/70 dark:bg-violet-500/50' }]
                    : []),
                ]}
              />
            )}

            {e.status === 'ok' ? (
              <div className="grid gap-3 md:grid-cols-3">
                {e.scenarios.map((s) => (
                  <div key={s.key} className={cn('rounded-xl border p-3', SCENARIO_TONE[s.key])} data-testid={`scenario-${s.key}`}>
                    <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
                    <p className="text-xl font-bold tabular-nums">{fmtLpa(s.annual)}</p>
                    <p className={cn('text-xs font-medium', s.belowCurrent ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-300')}>
                      {pctText(s.pct)} {s.annualDiff != null && `(${s.annualDiff >= 0 ? '+' : '−'}${fmtLpa(Math.abs(s.annualDiff))})`}
                    </p>
                    <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-muted-foreground">
                      {s.evidence.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                      {s.assumptions.map((x) => (
                        <li key={x} className="text-amber-700 dark:text-amber-300">
                          {x}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              usedRows.length > 0 && (
                <Notice tone="warn" title="Not enough evidence for salary scenarios">
                  {e.reasons.join(' ')}
                </Notice>
              )
            )}
            {e.manualTarget && (
              <p className="text-xs text-muted-foreground">
                Your own target of <span className="font-medium text-foreground">{fmtLpa(e.manualTarget.annual)}</span> ({pctText(e.manualTarget.pct)}) is {e.manualTarget.position}.
              </p>
            )}
            {(e.verified.length > 0 || e.assumptions.length > 0) && (
              <div className="grid gap-3 text-xs md:grid-cols-2">
                <div>
                  <p className="mb-1 font-medium">Verified by you</p>
                  {e.verified.length ? (
                    <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
                      {e.verified.map((v) => (
                        <li key={v}>{v}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">Nothing confirmed yet.</p>
                  )}
                </div>
                <div>
                  <p className="mb-1 font-medium">Assumptions</p>
                  {e.assumptions.length ? (
                    <ul className="list-disc space-y-0.5 pl-4 text-amber-700 dark:text-amber-300">
                      {e.assumptions.map((v) => (
                        <li key={v}>{v}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">None.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </Card>
        <Calculator profile={summary.profile} scenarios={e.scenarios} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Resume analysis"
            icon={<FileText className="size-5 text-primary" />}
            action={
              <Button size="sm" variant="ghost" onClick={() => go('profile')}>
                Details
              </Button>
            }
          />
          <div className="px-3 pb-5 text-sm sm:px-5">
            {summary.resume ? (
              <>
                <p className="text-3xl font-bold tabular-nums">
                  {summary.resume.alignment.employer}
                  <span className="text-base font-normal text-muted-foreground">/{summary.resume.alignment.coreTotal}</span>
                </p>
                <p className="text-xs text-muted-foreground">core backend skills with employer evidence</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {summary.resume.alignment.projectOnly} projects only · {summary.resume.alignment.listedOnly} listed only · {summary.resume.alignment.missing} not found
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">Upload your resume to see strengths and gaps.</p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Market insights" subtitle={summary.demand.posts ? `Skills in ${summary.demand.posts} saved job descriptions` : undefined} icon={<LineChart className="size-5 text-primary" />} />
          <div className="px-3 pb-5 sm:px-5">
            {summary.demand.skills.length ? (
              <HBarList items={summary.demand.skills.slice(0, 7).map((s) => ({ key: s.key, label: s.label, value: s.pct, right: `${s.pct}%` }))} max={100} />
            ) : (
              <p className="text-sm text-muted-foreground">Save real job descriptions in Market Research to see which skills employers ask for.</p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Negotiation practice"
            icon={<MessageSquareText className="size-5 text-primary" />}
            action={
              <Button size="sm" variant="gradient" onClick={() => go('practice')}>
                Start practice
              </Button>
            }
          />
          <div className="space-y-1 px-3 pb-5 text-sm sm:px-5">
            <p>
              <span className="text-2xl font-bold tabular-nums">{summary.practice.scenariosPracticed}</span>
              <span className="text-muted-foreground">/10 scenarios practised</span>
            </p>
            <p className="text-xs text-muted-foreground">
              {summary.practice.attempts} attempts · {summary.practice.strongScenarios} scenarios with a best score of 70+
            </p>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Offer comparison"
            icon={<Briefcase className="size-5 text-primary" />}
            action={
              <Button size="sm" variant="ghost" onClick={() => go('offers')}>
                Compare
              </Button>
            }
          />
          <div className="px-3 pb-5 sm:px-5">
            {!offers.data?.items.length ? (
              <p className="text-sm text-muted-foreground">No offers recorded.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b">
                    <th className="py-1.5 font-medium">Company</th>
                    <th className="py-1.5 font-medium">Fixed</th>
                    <th className="py-1.5 font-medium">Guaranteed yr 1</th>
                    <th className="py-1.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {offers.data.items.slice(0, 5).map((o) => (
                    <tr key={o.id} className="border-b last:border-0">
                      <td className="py-1.5">{o.company}</td>
                      <td className="py-1.5 tabular-nums">{fmtLpa(o.fixedAnnual)}</td>
                      <td className="py-1.5 tabular-nums">{fmtLpa(o.yearOne.guaranteed)}</td>
                      <td className="py-1.5">
                        <Badge tone={OFFER_TONE[o.status] ?? 'slate'}>{salaryLabel(o.status)}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Career growth roadmap"
            icon={<Route className="size-5 text-primary" />}
            action={
              <Button size="sm" variant="ghost" onClick={() => go('roadmap')}>
                Open
              </Button>
            }
          />
          <div className="px-3 pb-5 sm:px-5">
            {roadmap.isLoading ? (
              <Skeleton className="h-24" />
            ) : (
              <ol className="space-y-2">
                {(roadmap.data?.items ?? []).filter((i) => i.status !== 'strong').slice(0, 4).map((i, n) => (
                  <li key={i.key} className="flex items-start gap-2 text-sm">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary">{n + 1}</span>
                    <span>
                      <span className="font-medium">{i.label}</span>
                      <span className="block text-xs text-muted-foreground">{i.reason}</span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Latest market research" subtitle={`${summary.benchmarkCount} benchmarks recorded`} icon={<BarChart3 className="size-5 text-primary" />} />
          <div className="px-3 pb-5 sm:px-5">
            {!summary.latestBenchmarks.length ? (
              <p className="text-sm text-muted-foreground">No benchmarks recorded yet.</p>
            ) : (
              <ul className="divide-y">
                {summary.latestBenchmarks.map((b) => (
                  <li key={b.id} className="flex items-start justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{b.role}</p>
                      <p className="text-xs text-muted-foreground">
                        <SourceLink b={b} /> · {b.location} · {fmtDate(b.retrievedDate)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="tabular-nums">{fmtLpa(b.medianAnnual ?? b.maxAnnual ?? b.minAnnual)}</span>
                      <FreshnessBadge value={b.freshness} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Negotiation history"
            icon={<Handshake className="size-5 text-primary" />}
            action={
              <Button size="sm" variant="ghost" onClick={() => go('offers')}>
                All
              </Button>
            }
          />
          <div className="px-3 pb-5 sm:px-5">
            {!summary.negotiations.length ? (
              <p className="text-sm text-muted-foreground">No discussions logged.</p>
            ) : (
              <ul className="divide-y">
                {summary.negotiations.map((n) => (
                  <li key={n.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{n.company}</p>
                      <p className="text-xs text-muted-foreground">
                        {fmtDate(n.discussionDate)} · quoted {fmtLpa(n.initialExpectation)} · offered {fmtLpa(n.finalOffer ?? n.firstOffer)}
                      </p>
                    </div>
                    <Badge tone={OFFER_TONE[n.outcome] ?? 'slate'}>{salaryLabel(n.outcome)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
