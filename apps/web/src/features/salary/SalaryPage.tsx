import { useSearchParams } from 'react-router';
import { BarChart3, Briefcase, CheckCircle2, Circle, IndianRupee, Target, TrendingUp, Trophy } from 'lucide-react';
import { fmtLpa, parseMarketRoles, pctIncrease, SALARY_TYPES, salaryLabel, type MarketRole, type SalaryType } from '@progressstack/shared';
import { useAuth } from '@/features/auth/AuthProvider';
import { Select } from '@/components/ui/form';
import { Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/misc';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader, StatCard, type IconTone } from '@/components/shared/StatCard';
import { todayIn } from '@/features/schedule/shared';
import { useSummary } from './api';
import { MarketTab } from './MarketTab';
import { OffersTab } from './OffersTab';
import { OverviewTab } from './OverviewTab';
import { PracticeTab } from './PracticeTab';
import { ProfileTab } from './ProfileTab';
import { RoadmapTab } from './RoadmapTab';
import { Notice, pctText } from './shared';

const TABS = ['overview', 'profile', 'market', 'practice', 'offers', 'roadmap'] as const;
type Tab = (typeof TABS)[number];
const TAB_LABEL: Record<Tab, string> = {
  overview: 'Overview',
  profile: 'My Profile & Resume',
  market: 'Market Research',
  practice: 'HR Negotiation Practice',
  offers: 'Offers & History',
  roadmap: 'Growth Roadmap',
};

export function SalaryPage() {
  const { preferences } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = (TABS as readonly string[]).includes(params.get('tab') ?? '') ? (params.get('tab') as Tab) : 'overview';
  const type = (SALARY_TYPES as readonly string[]).includes(params.get('type') ?? '') ? (params.get('type') as SalaryType) : 'total_cash';
  // Read the live URL: back-to-back tab and type changes would otherwise rebuild from a stale render and drop one.
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(window.location.search);
    next.set(key, value);
    setParams(next, { replace: true });
  };
  const go = (t: string) => setParam('tab', t);
  const roles = parseMarketRoles(params.get('roles'));
  const setRoles = (next: MarketRole[]) => {
    const p = new URLSearchParams(window.location.search);
    if (next.length) p.set('roles', next.join(','));
    else p.delete('roles');
    setParams(p, { replace: true });
  };

  const q = useSummary(type, roles);
  const s = q.data;
  const today = s?.today ?? todayIn(preferences?.timezone || 'Asia/Kolkata');
  const e = s?.engine;
  // Targets and current pay are only subtracted when they measure the same thing (CTC vs CTC, or same-type market figures).
  const ownTarget = type === 'total_cash' ? (s?.profile?.targetCtc ?? null) : null;
  const target = ownTarget ?? e?.scenarios.find((x) => x.key === 'target')?.annual ?? null;
  const targetFromMarket = !ownTarget && target != null;
  const base = ownTarget ? (s?.profile?.currentCtc ?? null) : (e?.current ?? null);
  const increase = target != null && base ? target - base : null;

  const cards: { key: string; label: string; value: React.ReactNode; sub: string; tone: IconTone; icon: React.ReactNode; tab: Tab }[] = s
    ? [
        {
          key: 'current',
          label: type === 'fixed' && e?.current ? e.currentLabel : 'Current CTC',
          value: e?.current ? fmtLpa(e.current) : 'Not set',
          sub: s.profile ? (s.profile.confirmed ? 'Confirmed by you' : 'Unconfirmed') : 'Add your profile',
          tone: 'blue',
          icon: <IndianRupee />,
          tab: 'profile',
        },
        {
          key: 'target',
          label: type === 'fixed' ? 'Target fixed pay' : 'Target CTC',
          value: target ? fmtLpa(target) : 'Not set',
          sub: targetFromMarket ? 'Market-based target scenario' : ownTarget ? 'Your target' : 'Set a target or add benchmarks',
          tone: 'violet',
          icon: <Target />,
          tab: 'profile',
        },
        {
          key: 'increase',
          label: 'Potential increase',
          value: increase != null ? `${increase >= 0 ? '+' : '−'}${fmtLpa(Math.abs(increase))}` : '—',
          sub: increase != null ? `${pctText(pctIncrease(base, target))} vs current` : 'Needs current and target',
          tone: 'green',
          icon: <TrendingUp />,
          tab: 'overview',
        },
        {
          key: 'market',
          label: 'Market benchmark range',
          // Long text: smaller on phones so it wraps inside a half-width card.
          value: (
            <span className="block text-xl leading-tight break-words md:text-2xl">
              {e?.market ? `${fmtLpa(e.market.low)} – ${fmtLpa(e.market.high)}` : 'Insufficient data'}
            </span>
          ),
          sub: e?.market ? `${e.market.count} comparable · ${salaryLabel(type)}` : `${s.benchmarkCount} benchmarks recorded`,
          tone: 'amber',
          icon: <BarChart3 />,
          tab: 'market',
        },
        {
          key: 'offers',
          label: 'Active offers',
          value: String(s.offers.active),
          sub: `${s.offers.total} offers recorded`,
          tone: 'orange',
          icon: <Briefcase />,
          tab: 'offers',
        },
        {
          key: 'readiness',
          label: 'Negotiation readiness',
          value: `${s.readiness.done}/${s.readiness.total}`,
          sub: 'Preparation steps done',
          tone: 'teal',
          icon: <Trophy />,
          tab: 'practice',
        },
      ]
    : [];

  return (
    <>
      <PageHeader
        title="Salary Intelligence"
        subtitle="Understand your market value, prepare for HR discussions and plan the skills behind your next raise."
        actions={
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Compare</span>
            <Select
              aria-label="Salary type"
              value={type}
              onChange={(ev) => setParam('type', ev.target.value)}
              options={SALARY_TYPES.map((t) => ({ value: t, label: salaryLabel(t) }))}
              className="w-44"
            />
          </div>
        }
      />

      {q.isError ? (
        <div className="mb-5">
          <QueryError error={q.error} onRetry={() => q.refetch()} />
        </div>
      ) : (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
          {q.isLoading
            ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-24" />)
            : cards.map((c) => (
                <button key={c.key} type="button" onClick={() => go(c.tab)} className="rounded-2xl text-left transition hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none" data-testid={`salary-card-${c.key}`}>
                  <StatCard icon={c.icon} label={c.label} value={c.value} sub={c.sub} tone={c.tone} className="h-full" />
                </button>
              ))}
        </div>
      )}

      {s && !s.profile && (
        <Notice tone="warn" className="mb-5" title="Start with your salary profile">
          Nothing here is pre-filled from guesses. Enter your current pay and confirm it in My Profile so calculations use your verified numbers.
        </Notice>
      )}

      <Tabs value={tab} onValueChange={go}>
        <TabsList className="scrollbar-thin mb-5 overflow-x-auto">
          {TABS.map((t) => (
            <TabsTrigger key={t} value={t} className="whitespace-nowrap">
              {TAB_LABEL[t]}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="overview">
          {s ? (
            <>
              <OverviewTab summary={s} go={go} />
              <section className="mt-5 rounded-2xl border bg-card p-4 sm:p-5">
                <h2 className="mb-3 text-sm font-semibold">Negotiation readiness</h2>
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {s.readiness.items.map((r) => (
                    <li key={r.key} className="flex items-start gap-2 text-sm">
                      {r.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                      <span>
                        {r.label}
                        <span className="block text-xs text-muted-foreground">{r.detail}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          ) : (
            !q.isError && <Skeleton className="h-96" />
          )}
        </TabsContent>
        <TabsContent value="profile">
          <ProfileTab />
        </TabsContent>
        <TabsContent value="market">
          <MarketTab engine={e} today={today} roles={roles} onRolesChange={setRoles} />
        </TabsContent>
        <TabsContent value="practice">
          <PracticeTab />
        </TabsContent>
        <TabsContent value="offers">
          <OffersTab profile={s?.profile ?? null} today={today} />
        </TabsContent>
        <TabsContent value="roadmap">
          <RoadmapTab today={today} />
        </TabsContent>
      </Tabs>
    </>
  );
}
