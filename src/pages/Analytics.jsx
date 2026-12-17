import { useState } from 'react';
import { Activity, CalendarRange, Clock, Crown, IndianRupee, Repeat, Sunrise, Table2, TrendingUp, UserPlus, Wallet } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { cleanParams } from '../lib/api';
import { money, monthLabel, num, titleCase } from '../lib/format';
import { Card, CardHeader, ErrorBox, Input, PageHeader, Segmented, Spinner, StatCard, Table, Td, Th, cx } from '../components/ui';
import { Bars, RankBars, SplitBar, Trend } from '../components/charts';

const RANGES = [
  { value: '3', label: '3M' },
  { value: '6', label: '6M' },
  { value: '12', label: '12M' },
  { value: '24', label: '24M' },
  { value: 'custom', label: 'Custom' },
];

const moneyAxis = (v, axis) => money(v, { compact: axis });
const hourLabel = (h) => {
  const n = Number(String(h).slice(0, 2));
  return `${n % 12 || 12}${n < 12 ? 'am' : 'pm'}`;
};

/** Chart card with a table-view toggle, so every chart is readable without colour or hover. */
function ChartCard({ title, subtitle, icon, rows, columns, children, className, insight }) {
  const [table, setTable] = useState(false);
  return (
    <Card className={className}>
      <CardHeader
        title={title}
        subtitle={subtitle}
        icon={icon}
        action={
          rows && (
            <button
              onClick={() => setTable((t) => !t)}
              aria-pressed={table}
              className={cx('inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs', table ? 'border-volt/50 text-volt' : 'border-line text-muted hover:text-fg')}
            >
              <Table2 className="size-3.5" /> Table
            </button>
          )
        }
      />
      {insight && <p className="px-5 pt-3 text-sm text-muted">{insight}</p>}
      <div className="p-3 sm:p-5">
        {table ? (
          <div className="max-h-72 overflow-auto rounded-lg border border-line">
            <Table head={columns.map((c) => <Th key={c.label}>{c.label}</Th>)}>
              {rows.map((r, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <Td key={c.label} className="tabular">
                      {c.value(r)}
                    </Td>
                  ))}
                </tr>
              ))}
            </Table>
          </div>
        ) : (
          children
        )}
      </div>
    </Card>
  );
}

const Insight = ({ children }) => <span className="font-semibold text-fg">{children}</span>;

export default function Analytics() {
  const [range, setRange] = useState('12');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const params = range === 'custom' ? cleanParams(custom) : { months: range };
  const ready = range !== 'custom' || (custom.from && custom.to);
  const { data, loading, error, reload } = useFetch(ready ? '/analytics/overview' : null, params);

  return (
    <>
      <PageHeader title="Analytics" subtitle="Revenue, best-selling plans, and when members join and train.">
        <div className="flex flex-wrap items-end gap-2">
          <Segmented value={range} onChange={setRange} options={RANGES} />
          {range === 'custom' && (
            <div className="flex gap-2">
              <Input type="date" aria-label="From" value={custom.from} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
              <Input type="date" aria-label="To" value={custom.to} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} />
            </div>
          )}
        </div>
      </PageHeader>

      {!ready && <p className="text-sm text-muted">Pick a start and end date.</p>}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {ready && loading && !data && <Spinner />}

      {data && (
        <div className={cx('space-y-6 transition-opacity', loading && 'opacity-60')}>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Revenue collected" value={money(data.totals.revenue, { compact: data.totals.revenue >= 1e6 })} icon={IndianRupee} />
            <StatCard label="Avg / month" value={money(data.totals.avgMonthlyRevenue, { compact: data.totals.avgMonthlyRevenue >= 1e6 })} icon={TrendingUp} />
            <StatCard label="New members" value={num(data.totals.joins)} icon={UserPlus} tone="blaze" />
            <StatCard label="Renewal rate" value={`${data.retention.rate}%`} hint={`${data.retention.renewed} of ${data.retention.members} renewed at least once`} icon={Repeat} tone="good" />
          </section>

          <ChartCard
            title="Revenue by month"
            subtitle="Fees actually collected"
            icon={IndianRupee}
            rows={data.monthly}
            columns={[
              { label: 'Month', value: (r) => monthLabel(r.month) },
              { label: 'Revenue', value: (r) => money(r.revenue) },
              { label: 'Payments', value: (r) => r.payments },
            ]}
          >
            <Trend data={data.monthly} x="month" y="revenue" formatValue={moneyAxis} tickFormatter={monthLabel} />
          </ChartCard>

          <div className="grid gap-6 lg:grid-cols-5">
            <ChartCard
              className="lg:col-span-3"
              title="Best-paying plans"
              subtitle="Plans sold in this period, ranked by money collected"
              icon={Crown}
              insight={
                data.plans[0] && (
                  <>
                    <Insight>{data.plans[0].planName}</Insight> brings in the most: {money(data.plans[0].collected)} from {data.plans[0].sold} sales.
                  </>
                )
              }
              rows={data.plans}
              columns={[
                { label: 'Plan', value: (r) => r.planName },
                { label: 'Sold', value: (r) => r.sold },
                { label: 'Members', value: (r) => r.members },
                { label: 'Collected', value: (r) => money(r.collected) },
                { label: 'Avg ticket', value: (r) => money(r.avgTicket) },
                { label: 'Per month', value: (r) => (r.perMonth ? money(r.perMonth) : '—') },
              ]}
            >
              {data.plans.length ? <RankBars data={data.plans} label="planName" value="collected" formatValue={(v) => money(v, { compact: true })} /> : <p className="text-sm text-muted">No plans sold in this range.</p>}
            </ChartCard>

            <Card className="lg:col-span-2">
              <CardHeader title="Plan scorecard" subtitle="Volume vs. value" icon={Activity} />
              <ul className="divide-y divide-line px-5 py-2">
                {data.plans.map((p, i) => (
                  <li key={p.planName} className="flex items-center gap-3 py-3">
                    <span className={cx('grid size-7 place-items-center rounded-md text-xs font-bold', i === 0 ? 'bg-volt text-ink' : 'bg-surface-2 text-muted')}>{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{p.planName}</p>
                      <p className="text-xs text-muted">
                        {p.sold} sold · {p.members} members{p.perMonth ? ` · ${money(p.perMonth)}/mo` : ''}
                      </p>
                    </div>
                    <span className="text-sm font-semibold tabular">{money(p.collected, { compact: true })}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title="What time do new members join?"
              subtitle="Sign-ups by hour of day"
              icon={Sunrise}
              insight={
                data.joins.peakHour.count > 0 && (
                  <>
                    Most sign-ups around <Insight>{hourLabel(data.joins.peakHour.hour)}</Insight>; quietest around <Insight>{hourLabel(data.joins.lowHour.hour)}</Insight>.
                  </>
                )
              }
              rows={data.joins.byHour}
              columns={[
                { label: 'Hour', value: (r) => r.label },
                { label: 'Joins', value: (r) => r.count },
              ]}
            >
              <Bars data={data.joins.byHour} x="label" y="count" unit="joins" tickFormatter={hourLabel} interval={2} highlight={(d) => d.hour === data.joins.peakHour.hour} />
            </ChartCard>

            <ChartCard
              title="Peak training hours"
              subtitle="Check-ins by hour of day"
              icon={Clock}
              insight={
                data.checkins.peakHour.count > 0 && (
                  <>
                    Busiest at <Insight>{hourLabel(data.checkins.peakHour.hour)}</Insight> ({num(data.checkins.peakHour.count)} check-ins); quietest at <Insight>{hourLabel(data.checkins.lowHour.hour)}</Insight>, a good slot for off-peak offers.
                  </>
                )
              }
              rows={data.checkins.byHour}
              columns={[
                { label: 'Hour', value: (r) => r.label },
                { label: 'Check-ins', value: (r) => r.count },
              ]}
            >
              <Bars data={data.checkins.byHour} x="label" y="count" unit="check-ins" tickFormatter={hourLabel} interval={2} highlight={(d) => d.hour === data.checkins.peakHour.hour} />
            </ChartCard>

            <ChartCard
              title="New members per month"
              icon={UserPlus}
              rows={data.monthly}
              columns={[
                { label: 'Month', value: (r) => monthLabel(r.month) },
                { label: 'Joins', value: (r) => r.joins },
              ]}
            >
              <Bars
                data={data.monthly}
                x="month"
                y="joins"
                unit="joins"
                tickFormatter={monthLabel}
                highlight={(d) => d.joins === Math.max(...data.monthly.map((m) => m.joins))}
              />
            </ChartCard>

            <ChartCard
              title="Busiest days"
              subtitle="Check-ins and sign-ups by weekday"
              icon={CalendarRange}
              rows={data.checkins.byWeekday.map((d, i) => ({ ...d, joins: data.joins.byWeekday[i].count }))}
              columns={[
                { label: 'Day', value: (r) => r.day },
                { label: 'Check-ins', value: (r) => r.count },
                { label: 'Joins', value: (r) => r.joins },
              ]}
            >
              <Bars
                data={data.checkins.byWeekday}
                x="day"
                y="count"
                unit="check-ins"
                interval={0}
                highlight={(d) => d.count === Math.max(...data.checkins.byWeekday.map((w) => w.count))}
              />
            </ChartCard>

            <Card>
              <CardHeader title="Payment modes" subtitle="How members pay" icon={Wallet} />
              <div className="p-5">
                <SplitBar
                  parts={data.paymentModes.map((m, i) => ({
                    label: titleCase(m.mode),
                    value: m.amount,
                    display: money(m.amount, { compact: true }),
                    // Validated 3-slot categorical set; anything beyond folds into neutral.
                    className: ['bg-[#338ced]', 'bg-[#e76624]', 'bg-[#00a888]'][i] || 'bg-[#6b6b73]',
                  }))}
                />
              </div>
            </Card>

            <Card>
              <CardHeader title="Member goals" subtitle="What your members train for" icon={Activity} />
              <ul className="space-y-3 p-5">
                {data.goals.map((g) => {
                  const max = Math.max(...data.goals.map((x) => x.count)) || 1;
                  return (
                    <li key={g.goal} className="text-sm">
                      <div className="mb-1 flex justify-between">
                        <span>{titleCase(g.goal)}</span>
                        <span className="font-semibold tabular">{g.count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-2">
                        <div className="h-2 rounded-full bg-volt" style={{ width: `${(g.count / max) * 100}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
