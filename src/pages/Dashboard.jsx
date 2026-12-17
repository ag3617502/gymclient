import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CircleDollarSign, HandCoins, IndianRupee, TrendingDown, TrendingUp, UserPlus, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { dateTime, money, num, titleCase } from '../lib/format';
import { BANDS, Button, Card, CardHeader, Empty, ErrorBox, PageHeader, Spinner, StatCard, cx } from '../components/ui';
import { SplitBar } from '../components/charts';
import { MemberFormModal } from '../components/modals';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function AlertTile({ band, count, onClick }) {
  const b = BANDS[band];
  const Icon = b.icon;
  return (
    <button onClick={onClick} className={cx('flex items-center gap-4 rounded-2xl border p-4 text-left transition hover:brightness-125', b.cls)}>
      <span className={cx('grid size-11 shrink-0 place-items-center rounded-xl text-ink', b.bar)}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="font-display text-4xl leading-none text-fg">{count}</p>
        <p className="mt-1 text-xs font-semibold">{b.label}</p>
      </div>
      <ArrowRight className="ml-auto size-4 opacity-60" />
    </button>
  );
}

export default function Dashboard() {
  const { user, tenant, can } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch('/analytics/dashboard');
  const [adding, setAdding] = useState(false);

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const { members, fees, alerts, revenue, checkinsToday, recentPayments } = data;
  const delta = revenue.lastMonth ? Math.round(((revenue.thisMonth - revenue.lastMonth) / revenue.lastMonth) * 100) : null;
  const management = can('owner', 'manager');

  return (
    <>
      <PageHeader title={`${greeting()}, ${user.name.split(' ')[0]}`} subtitle={`Here's what's happening at ${tenant.name} today.`}>
        <Button variant="secondary" icon={CalendarCheck} onClick={() => navigate('/attendance')}>
          Check-in
        </Button>
        <Button icon={UserPlus} onClick={() => setAdding(true)}>
          Add member
        </Button>
      </PageHeader>

      {/* Fee alerts strip */}
      <section aria-label="Fee alerts" className="mb-6 grid gap-3 sm:grid-cols-3">
        <AlertTile band="red" count={alerts.red} onClick={() => navigate('/fee-alerts?band=red')} />
        <AlertTile band="orange" count={alerts.orange} onClick={() => navigate('/fee-alerts?band=orange')} />
        <AlertTile band="yellow" count={alerts.yellow} onClick={() => navigate('/fee-alerts?band=yellow')} />
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Active members" value={num(members.active)} hint={`${num(members.total)} total · ${num(members.expired)} expired`} icon={Users} onClick={() => navigate('/members?status=active')} />
        {management && (
          <StatCard
            label="Revenue this month"
            value={money(revenue.thisMonth, { compact: revenue.thisMonth >= 1e6 })}
            hint={
              delta === null ? (
                `Today ${money(revenue.today)}`
              ) : (
                <span className={cx('inline-flex items-center gap-1', delta >= 0 ? 'text-good' : 'text-critical')}>
                  {delta >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                  {Math.abs(delta)}% vs last month
                </span>
              )
            }
            icon={IndianRupee}
            onClick={() => navigate('/payments')}
          />
        )}
        <StatCard label="Fees fully paid" value={num(fees.paid)} hint={`of ${num(members.active)} active members`} icon={CircleDollarSign} tone="good" onClick={() => navigate('/members?status=active&feeStatus=paid')} />
        <StatCard
          label="Pending dues"
          value={money(fees.pendingDues, { compact: fees.pendingDues >= 1e6 })}
          hint={`${fees.partial} partial · ${fees.unpaid} unpaid`}
          icon={HandCoins}
          tone="critical"
          onClick={() => navigate('/members?status=active&feeStatus=unpaid')}
        />
        {!management && <StatCard label="Check-ins today" value={num(checkinsToday)} icon={CalendarCheck} tone="blaze" />}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Fee status" subtitle="Members with an active plan" icon={CircleDollarSign} />
          <div className="p-5">
            <SplitBar
              parts={[
                { label: 'Paid', value: fees.paid, className: 'bg-good' },
                { label: 'Partial', value: fees.partial, className: 'bg-warning' },
                { label: 'Unpaid', value: fees.unpaid, className: 'bg-critical' },
              ]}
            />
            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5 text-center">
              <div>
                <p className="font-display text-3xl leading-none">{num(members.newThisMonth)}</p>
                <p className="mt-1 text-xs text-muted">Joined this month</p>
              </div>
              <div>
                <p className="font-display text-3xl leading-none">{num(checkinsToday)}</p>
                <p className="mt-1 text-xs text-muted">Check-ins today</p>
              </div>
              <div>
                <p className="font-display text-3xl leading-none">{num(members.noPlan)}</p>
                <p className="mt-1 text-xs text-muted">No plan yet</p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader
            title="Recent payments"
            icon={IndianRupee}
            action={
              management && (
                <Link to="/payments" className="text-xs font-semibold text-volt hover:underline">
                  View all
                </Link>
              )
            }
          />
          {recentPayments.length === 0 ? (
            <Empty title="No payments yet" />
          ) : (
            <ul className="divide-y divide-line px-2 py-2">
              {recentPayments.map((p) => (
                <li key={p._id}>
                  <Link to={`/members/${p.member?._id}`} className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-surface-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{p.member?.name}</p>
                      <p className="text-xs text-muted">
                        {p.planName} · {titleCase(p.mode)} · {dateTime(p.paidAt)}
                      </p>
                    </div>
                    <span className="font-semibold tabular text-good">+{money(p.amount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <MemberFormModal open={adding} onClose={() => setAdding(false)} onSaved={(m) => navigate(`/members/${m._id}`)} />
    </>
  );
}
