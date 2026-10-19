import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useWaterInsights } from './api';

export function WaterInsights({ from, to }: { from: string; to: string }) {
  const query = useWaterInsights(from, to, true);
  if (query.isPending) return <section className="care-panel" role="status">Loading water insights…</section>;
  if (query.isError) {
    return (
      <section className="care-panel" role="alert">
        {query.error.message}
        <button onClick={() => query.refetch()}>Retry</button>
      </section>
    );
  }
  const data = query.data;
  const format = (ml: number) => `${Math.round(ml).toLocaleString()} ml`;
  const chartData = data.distribution.map((row) => ({ period: row.period, ml: row.totalMl }));
  return (
    <section className="care-panel">
      <h2>Water insights</h2>
      <dl className="care-form-grid">
        <div>
          <dt>Daily average</dt>
          <dd>{format(data.averageMl)}</dd>
        </div>
        <div>
          <dt>Days at target</dt>
          <dd>
            {data.daysAtGoal} / {data.days}
          </dd>
        </div>
        <div>
          <dt>Highest daily intake</dt>
          <dd>{format(data.bestDayMl)}</dd>
        </div>
        <div>
          <dt>Total intake</dt>
          <dd>{format(data.totalMl)}</dd>
        </div>
      </dl>
      <h3>Intake by time of day</h3>
      {!data.distribution.length ? (
        <p className="care-muted">Log water to see your intake distribution.</p>
      ) : (
        <>
          <div className="care-reference-chart" role="img" aria-label={`Water intake by period: ${chartData.map((r) => `${r.period} ${r.ml} ml`).join(', ')}`}>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(value) => format(Number(value ?? 0))} />
                <Bar dataKey="ml" fill="#38BDF8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {data.distribution.map((row) => (
            <div className="care-goal-row" key={row.period}>
              <div>
                <strong>{row.period}</strong>
                <small>{format(row.totalMl)}</small>
                <progress aria-label={`${row.period} intake`} value={row.totalMl} max={data.totalMl || 1} />
              </div>
            </div>
          ))}
        </>
      )}
      <p className="care-muted">Averages include days with no logged intake. Times use the dates and local times saved with your records.</p>
    </section>
  );
}
